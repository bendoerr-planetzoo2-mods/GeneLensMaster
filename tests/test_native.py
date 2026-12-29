"""Test the DLL outside the game, on memory laid out like the game's.

Usage (Windows, 64-bit Python, after a build):
  python tests/test_native.py [BUILD]   (default build)
"""
import ctypes
import struct
import subprocess
import sys
import unittest
from pathlib import Path

BUILD = Path(sys.argv.pop(1) if len(sys.argv) > 1 else "build").resolve()
DLL = str(BUILD / "GeneLensMaster" / "native" / "genelensmaster.dll")

INTEGER, C_FUNCTION, STRING, LUA_CLOSURE, USERDATA = 0x13, 0x16, 0x44, 0x46, 0x47
MANAGER_FIELD = 0x50
GENES = [(i * 7 + i // 5) % 4 for i in range(60)]
COLOR = [0, 3, 1, 2, 0, 1, 3, 0, 2, 1, 0, 2]
ANIMAL, UNKNOWN = 7, 8
IDS = [f"00000000-0000-0000-0000-{i:012d}" for i in range(5)]


def letters(packed, count):
    return [packed >> (2 * i) & 3 for i in range(count)]


class GameMemory(unittest.TestCase):
    def setUp(self):
        kernel = ctypes.windll.kernel32
        kernel.VirtualAlloc.restype = ctypes.c_void_p
        kernel.VirtualAlloc.argtypes = [ctypes.c_void_p, ctypes.c_size_t, ctypes.c_uint, ctypes.c_uint]
        self.memory = kernel.VirtualAlloc(None, 0x40000, 0x3000, 0x40)   # read, write and execute
        self.used = 0

        self.dll = ctypes.CDLL(DLL)
        self.dll.ReadGenes.argtypes = [ctypes.c_void_p]
        self.dll.ReadGenes.restype = ctypes.c_int

    def new(self, size):
        at = self.memory + self.used
        self.used += (size + 15) & ~15
        self.assertLess(self.used, 0x40000)
        return at

    def put(self, at, data):
        ctypes.memmove(at, data, len(data))

    def closure(self, *upvalues):
        at = self.new(0x20 + 8 * len(upvalues))
        self.put(at + 10, bytes([len(upvalues)]))
        for i, (value, kind) in enumerate(upvalues):
            slot, upvalue = self.new(0x18), self.new(0x8)
            self.put(slot, struct.pack("<QQi", value, 0, kind))
            self.put(upvalue, struct.pack("<Q", slot))
            self.put(at + 0x20 + 8 * i, struct.pack("<Q", upvalue))
        return at

    def call(self, *arguments):
        state, info, stack = self.new(0x30), self.new(0x8), self.new(0x18 * 8)
        for i, (value, kind) in enumerate(arguments, 1):
            self.put(stack + 0x18 * i, struct.pack("<QQi", value, 0, kind))
        top = stack + 0x18 * (len(arguments) + 1)
        self.put(state + 0x10, struct.pack("<Q", top))
        self.put(info, struct.pack("<Q", stack))
        self.put(state + 0x20, struct.pack("<Q", info))

        count = self.dll.ReadGenes(state)
        new_top, = struct.unpack("<Q", ctypes.string_at(state + 0x10, 8))
        self.assertEqual(new_top, top + 0x18 * count)
        results = [struct.unpack("<qqi", ctypes.string_at(top + 0x18 * i, 20)) for i in range(count)]
        self.assertTrue(all(kind == INTEGER for _, _, kind in results))
        return [value for value, _, _ in results]

    def object(self, address):
        userdata = self.new(0x40)
        self.put(userdata + 0x30, struct.pack("<Q", address))
        return userdata

    def lua_text(self, text):
        at = self.new(0x18 + len(text) + 1)
        self.put(at + 0x18, text.encode() + b"\0")
        return at

    def game_text(self, text):
        at = self.new(0x14 + len(text) + 1)
        self.put(at, struct.pack("<QQi", len(text), len(text), 1) + text.encode() + b"\0")
        return at

    def assert_letters(self, results, color=COLOR):
        self.assertEqual(len(results), 3)
        self.assertEqual(letters(results[0], 12), color)
        self.assertEqual(letters(results[1], 30) + letters(results[2], 30), GENES)


class InTheZoo(GameMemory):
    def setUp(self):
        super().setUp()
        self.record, empty = self.new(0x190), self.new(0x190)
        self.put(self.record + 0x1E, bytes(GENES))
        self.put(self.record + 0x5F, bytes(COLOR))
        # cmp rdx,ANIMAL; mov rax,record; je +10; mov rax,empty; ret
        find = self.new(0x40)
        self.put(find, b"\x48\x83\xFA" + bytes([ANIMAL]) + b"\x48\xB8" + struct.pack("<Q", self.record)
                 + b"\x74\x0A\x48\xB8" + struct.pack("<Q", empty) + b"\xC3")

        self.code = self.game_function(find)
        manager = self.new(0x10)
        self.animals = self.new(0x100)
        self.put(self.animals + MANAGER_FIELD, struct.pack("<Q", manager))
        self.userdata = self.object(self.animals)

    def game_function(self, find, offset=0x1E, field=MANAGER_FIELD):
        """The part of the game's GetGenes that the DLL looks for."""
        code = self.new(0x200)
        call = code + 0x20
        self.put(call, b"\x48\x8B\x4E" + bytes([field])                   # mov rcx,[rsi+field]
                 + b"\x48\x8B\xD7"                                        # mov rdx,rdi
                 + b"\xE8" + struct.pack("<i", find - (call + 12))        # call find
                 + b"\x90\x90\x0F\x10\x40" + bytes([offset]))             # movups xmm0,[rax+offset]
        return code

    def get_genes(self):
        return self.closure((self.code, C_FUNCTION), (self.userdata, USERDATA))

    def test_an_animal_gives_its_72_letters(self):
        self.assert_letters(self.call((self.get_genes(), LUA_CLOSURE), (ANIMAL, INTEGER)))

    def test_an_unknown_animal_gives_nothing(self):
        self.assertEqual(self.call((self.get_genes(), LUA_CLOSURE), (UNKNOWN, INTEGER)), [])
        self.assertEqual(self.call((self.get_genes(), LUA_CLOSURE), (0, INTEGER)), [])

    def test_a_letter_past_D_gives_nothing(self):
        for at in (0x1E, 0x1E + 59, 0x5F, 0x5F + 11):
            with self.subTest(at=at):
                before = ctypes.string_at(self.record + at, 1)
                self.put(self.record + at, b"\x04")
                self.assertEqual(self.call((self.get_genes(), LUA_CLOSURE), (ANIMAL, INTEGER)), [])
                self.put(self.record + at, before)

    def test_code_it_does_not_know_gives_nothing(self):
        moved = self.game_function(self.memory, offset=0x20)
        before = self.game_function(self.memory, field=0x80)    # 128 bytes before the object, not after
        blank = self.new(0x200)
        for code in (moved, before, blank, 8):
            with self.subTest(code=code):
                closure = self.closure((code, C_FUNCTION), (self.userdata, USERDATA))
                self.assertEqual(self.call((closure, LUA_CLOSURE), (ANIMAL, INTEGER)), [])

    def test_other_upvalues_give_nothing(self):
        for upvalues in ([(self.code, C_FUNCTION)],
                         [(self.userdata, USERDATA), (self.code, C_FUNCTION)],
                         [(self.code, C_FUNCTION), (16, USERDATA)],
                         [(self.code, C_FUNCTION), (self.new(0x40), USERDATA)]):
            with self.subTest(upvalues=upvalues):
                self.assertEqual(self.call((self.closure(*upvalues), LUA_CLOSURE), (ANIMAL, INTEGER)), [])

    def test_other_arguments_give_nothing(self):
        good = (self.get_genes(), LUA_CLOSURE)
        for arguments in ([], [good], [(5, INTEGER), (ANIMAL, INTEGER)], [good, (self.userdata, USERDATA)]):
            with self.subTest(arguments=arguments):
                self.assertEqual(self.call(*arguments), [])


class ByID:
    """Tests for animals read by ID. A class gives function(), the closure for the DLL, and first, where animal 0's letters are."""

    def read(self, text, kind=STRING):
        return self.call((self.function(), LUA_CLOSURE), (self.lua_text(text), kind))

    def test_each_animal_gives_its_own_letters(self):
        for i, name in enumerate(IDS[:4]):
            with self.subTest(name=name):
                self.assert_letters(self.read(name), COLOR[:11] + [i])

    def test_an_unknown_or_other_id_gives_nothing(self):
        for name in (IDS[4], IDS[0][:-1], IDS[0] + "0", ""):
            with self.subTest(name=name):
                self.assertEqual(self.read(name), [])
        self.assertEqual(self.read(IDS[0], INTEGER), [])

    def test_a_letter_past_D_gives_nothing(self):
        self.put(self.first + 71, b"\x04")
        self.assertEqual(self.read(IDS[0]), [])
        self.assert_letters(self.read(IDS[1]), COLOR[:11] + [1])


class InStorage(ByID, GameMemory):
    PLACES = (0, 63, 64, 127)       # of 128

    def setUp(self):
        super().setUp()
        size = 0x2E8
        places = self.new(16 + 128 * size)
        used = 0
        for i, place in enumerate(self.PLACES):
            used |= 1 << place
            at = places + 16 + place * size
            self.put(at, struct.pack("<Q", self.game_text(IDS[i])))
            self.put(at + 8 + 0x24, bytes(GENES + COLOR[:11] + [i]))
        self.put(places + 16 + 5 * size, struct.pack("<Q", self.game_text(IDS[4])))     # its bit isn't set
        self.put(places, used.to_bytes(16, "little"))
        self.first = places + 16 + 8 + 0x24

        self.table = self.new(0x20)
        self.put(self.table + 0x10, struct.pack("<QQ", 128, places))
        at = self.table
        for field in (0x30, 0x98, 0x378, 0x170):
            owner = self.new(0x400)
            self.put(owner + field, struct.pack("<Q", at))
            at = owner
        self.animals = self.object(at)

    def function(self, genes=0xC4, last=0x30):
        code = self.new(0x400)
        self.put(code + 0x200, b"\x4C\x8D\x45\xA0"                       # lea r8,[rbp-60]
                 + b"\x90" * 8 + b"\x49\x8B\x85\x70\x01\x00\x00")       # mov rax,[r13+170]
        self.put(code + 0x240, b"\x48\x8B\x88\x78\x03\x00\x00"           # mov rcx,[rax+378]
                 + b"\x48\x8B\x89\x98\x00\x00\x00"                      # mov rcx,[rcx+98]
                 + b"\x48\x8B\x49" + bytes([last])                       # mov rcx,[rcx+30]
                 + b"\xE8\x00\x00\x00\x00"                              # call
                 + b"\x0F\x10\x45" + bytes([genes]))                     # movups xmm0,[rbp-3C]
        return self.closure((code, C_FUNCTION), (self.animals, USERDATA))

    def test_code_it_does_not_know_gives_nothing(self):
        for change in ({"genes": 0xC8}, {"last": 0x80}):
            with self.subTest(change=change):
                self.assertEqual(self.call((self.function(**change), LUA_CLOSURE), (self.lua_text(IDS[0]), STRING)), [])

    def test_a_table_that_is_not_one_gives_nothing(self):
        for capacity in (0, 100, 1 << 40, -64):
            with self.subTest(capacity=capacity):
                self.put(self.table + 0x10, struct.pack("<q", capacity))
                self.assertEqual(self.read(IDS[0]), [])


class OnTheMarket(ByID, GameMemory):
    SIZE = 0xE0

    def setUp(self):
        super().setUp()
        listings = self.new(5 * self.SIZE)
        for i, name in enumerate(IDS):
            at = listings + i * self.SIZE + 0x10
            self.put(at + 0x20, struct.pack("<Q", self.game_text(name)))
            self.put(at + 0x6C, bytes(GENES + COLOR[:11] + [i % 4]))
        self.first = listings + 0x10 + 0x6C
        self.owner = self.new(0x800)
        self.put(self.owner + 0x778, struct.pack("<Qi", listings, 4))       # the fifth is past the end
        hub = self.new(0x100)
        self.put(hub + 0x48, struct.pack("<Q", self.owner))
        self.hub = self.object(hub)

    def function(self, genes=0x0C, size=SIZE, name=0x30):
        find = self.new(0x400)
        self.put(find + 0x10, b"\x48\x8B\x99\x78\x07\x00\x00\x90\x90"     # mov rbx,[rcx+778]
                 + b"\x8B\x81\x80\x07\x00\x00\x90\x90\x90"                # mov eax,[rcx+780]
                 + b"\x4C\x69\xC8" + struct.pack("<i", size))             # imul r9,rax,E0
        self.put(find + 0x50, b"\x48\x8B\x43" + bytes([name]))            # mov rax,[rbx+30]
        self.put(find + 0xF0, b"\x48\x8D\x53\x10")                        # lea rdx,[rbx+10]
        code = self.new(0x400)
        self.put(code + 0x174, b"\x49\x8B\x4D\x48")                       # mov rcx,[r13+48]
        call = code + 0x190
        self.put(call, b"\x48\x8D\x55\xA0"                                # lea rdx,[rbp-60]
                 + b"\xE8" + struct.pack("<i", find - (call + 9))          # call find
                 + b"\x0F\x10\x45" + bytes([genes]))                      # movups xmm0,[rbp+C]
        return self.closure((code, C_FUNCTION), (self.hub, USERDATA))

    def test_code_it_does_not_know_gives_nothing(self):
        for change in ({"genes": 0x10}, {"size": 0}, {"size": 0x10000}, {"name": 0x38}):
            with self.subTest(change=change):
                self.assertEqual(self.call((self.function(**change), LUA_CLOSURE), (self.lua_text(IDS[0]), STRING)), [])

    def test_no_listings_give_nothing(self):
        for number in (0, -1, 1 << 30):
            with self.subTest(number=number):
                self.put(self.owner + 0x780, struct.pack("<i", number))
                self.assertEqual(self.read(IDS[0]), [])


# Loads the DLL with rounding set to "down", then reads the rounding of a new thread
ROUNDING = """
import ctypes, sys, threading
control, mask = ctypes.CDLL("msvcrt")._controlfp, 0x300
control(0x100, mask)
ctypes.CDLL(sys.argv[1])
seen = []
thread = threading.Thread(target=lambda: seen.append(control(0, 0) & mask))
thread.start()
thread.join()
print(seen[0])
"""


class Threads(unittest.TestCase):
    def test_the_game_s_new_threads_keep_their_floating_point_mode(self):
        for name in (DLL, "kernel32.dll"):
            with self.subTest(name=name):
                run = subprocess.run([sys.executable, "-c", ROUNDING, name], capture_output=True, text=True, check=True)
                self.assertEqual(run.stdout.strip(), "0")


if __name__ == "__main__":
    unittest.main()
