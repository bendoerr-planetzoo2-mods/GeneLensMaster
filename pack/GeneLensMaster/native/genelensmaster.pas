{ ReadGenes(function, id), called from Lua: an animal's genes, from the game's memory.
    animals.GetGenes, entity                        an animal in the open zoo
    animals.GetMarketAnimalGenes, id                an animal in storage
    planetHub.GetMarketListingAnimalGenes, id       a listing on the Market
  Returns three integers, or nothing if any step looks unfamiliar:
    color       the color morph gene's 12 letters, 2 bits each (A = 0), the first one lowest
    low, high   the 60 letters of the other five genes, 30 in each. The game's function gives four of them, to check against
  ReadGenes writes nothing but its results, to Lua's stack.

  Offsets are from build 1.0.15.1072384. Each of the three is a Lua closure over the game's function
  and its object. That function's code shows where it finds an animal's record. }
library genelensmaster;
{$mode objfpc}
uses Windows;

const
  { Lua 5.3 as the game builds it }
  TV_SIZE = $18; TV_TYPE = $10; STATE_TOP = $10; STATE_CALL = $20;
  CLOSURE_COUNT = 10; CLOSURE_UPVALUES = $20; USERDATA_BODY = $30; STRING_BODY = $18;
  T_INTEGER = $13; T_CFUNCTION = $16; T_STRING = $44; T_LUACLOSURE = $46; T_USERDATA = $47;
  { a string of the game's: its length, 12 bytes, its text }
  TEXT_BODY = $14;
  ID_LENGTH = 36;
  GENES_COUNT = 60; COLOR_COUNT = 12;
  { a record of an animal in the zoo: grades between the genes and the color }
  ZOO_GENES = $1E; ZOO_COLOR = $5F;
  { of one in storage or on the Market: the color follows the genes }
  STORED_GENES = $24; LISTED_GENES = $6C; LISTED_ID = $20;
  { the table with the animals of all of the player's zoos and their storage: its capacity, and a pointer to a bit
    for each place, set if in use, followed by the places: a pointer to the ID, then the record }
  TABLE_CAPACITY = $10; TABLE_PLACES = $18; PLACE_SIZE = $2E8; PLACE_RECORD = 8;
  MOST = $100000;

type
  TFindRecord = function(manager: Pointer; entity: Int64): PByte;
  TValue = array[0..TV_SIZE - 1] of Byte;
  TCode = array[0..$3FF] of Byte;
  TID = array[0..ID_LENGTH] of Char;      { with the zero that ends it }
  TLetters = array[0..GENES_COUNT + COLOR_COUNT - 1] of Byte;
  TSource = (Unknown, Zoo, Stored, Listed);

{ False if the memory can't be read }
function Copy(source: Pointer; out target; size: PtrUInt): Boolean;
var got: PtrUInt;
begin
  Result := ReadProcessMemory(GetCurrentProcess, source, @target, size, got) and (got = size);
end;

function PointerAt(source: PByte): PByte;
begin
  if not Copy(source, Result, SizeOf(Result)) then Result := nil;
end;

{ The first place from first to last where the code has these bytes, or -1. '..' is any byte }
function Seek(const code: TCode; first, last: LongInt; const bytes: ShortString): LongInt;
const HEX = '0123456789ABCDEF';
var i, k: LongInt; same: Boolean;
begin
  if last > SizeOf(code) - Length(bytes) div 2 then last := SizeOf(code) - Length(bytes) div 2;
  if first < 0 then first := 0;
  for i := first to last do
  begin
    same := True; k := 0;
    while same and (k < Length(bytes) div 2) do
    begin
      same := (bytes[2 * k + 1] = '.') or (code[i + k] = (Pos(bytes[2 * k + 1], HEX) - 1) shl 4 + Pos(bytes[2 * k + 2], HEX) - 1);
      Inc(k);
    end;
    if same then Exit(i);
  end;
  Result := -1;
end;

function At32(const code: TCode; i: LongInt): LongInt;
begin
  Result := PLongInt(@code[i])^;
end;

var
  knownCode: PByte = nil;
  knownSource: TSource = Unknown;
  findRecord: TFindRecord = nil;
  { the way from the object to the zoo's animals, the table or the list of listings }
  way: array[0..3] of LongInt;
  { where the list of listings and their number are, the size of a listing, and its record in it }
  listing: record list, count, size, rec: LongInt; end;

{ mov rcx,[rsi+way]; mov rdx,rdi; call findRecord; then movups xmm0,[rax+ZOO_GENES] }
function LearnZoo(const b: TCode; code: PByte): Boolean;
var i: LongInt;
begin
  i := Seek(b, 0, $180, '488B4E..488BD7E8');
  Result := (i >= 0) and (b[i+3] < $80) and (Seek(b, i + 12, i + 44, '0F10401E') >= 0);
  if not Result then Exit;
  way[0] := b[i+3];
  findRecord := TFindRecord(code + i + 12 + At32(b, i + 8));
end;

{ mov rax,[r13+way]; ... mov rcx,[rax+way]; mov rcx,[rcx+way]; mov rcx,[rcx+way]; call: it copies the record to rbp-60;
  movups xmm0,[rbp-60+STORED_GENES] }
function LearnStored(const b: TCode): Boolean;
var i, k: LongInt;
begin
  i := Seek(b, 0, $380, '488B88........488B89........488B49..E8........0F1045C4');
  if i < 0 then Exit(False);
  k := Seek(b, i - $80, i, '498B85........');
  Result := (i >= $80) and (k >= 0) and (Seek(b, k - $40, k, '4C8D45A0') >= 0) and (b[i+17] < $80);
  if not Result then Exit;
  way[0] := At32(b, k + 3); way[1] := At32(b, i + 3); way[2] := At32(b, i + 10); way[3] := b[i+17];
end;

{ mov rcx,[r13+way]; ... lea rdx,[rbp-60]; call: it copies the record there; movups xmm0,[rbp-60+LISTED_GENES].
  The called function goes through the list: mov rbx,[rcx+list]; mov eax,[rcx+count]; imul r9,rax,size;
  mov rax,[rbx+rec+LISTED_ID]; lea rdx,[rbx+rec] }
function LearnListed(const b: TCode; code: PByte): Boolean;
var i, k: LongInt; f: TCode;
begin
  k := Seek(b, 0, $380, '488D55A0E8........0F10450C');
  if k < $40 then Exit(False);
  i := Seek(b, k - $40, k, '498B4D..');
  if (i < 0) or (b[i+3] >= $80) or not Copy(code + k + 9 + At32(b, k + 5), f, SizeOf(f)) then Exit(False);
  way[0] := b[i+3];
  i := Seek(f, 0, $40, '488B99........');
  if i < 0 then Exit(False);
  listing.list := At32(f, i + 3);
  i := Seek(f, i, i + $10, '8B81........');
  if i < 0 then Exit(False);
  listing.count := At32(f, i + 2);
  i := Seek(f, i, i + $10, '4C69C8........');
  if i < 0 then Exit(False);
  listing.size := At32(f, i + 3);
  k := Seek(f, i, i + $60, '488B43..');
  i := Seek(f, i, $180, '488D53..');
  Result := (k >= 0) and (i >= 0) and (f[k+3] = f[i+3] + LISTED_ID) and (listing.size > 0) and (listing.size < $1000);
  if Result then listing.rec := f[i+3];
end;

procedure Learn(code: PByte);
var b: TCode;
begin
  knownCode := code; knownSource := Unknown;
  if not Copy(code, b, SizeOf(b)) then Exit;
  if LearnZoo(b, code) then knownSource := Zoo
  else if LearnStored(b) then knownSource := Stored
  else if LearnListed(b, code) then knownSource := Listed;
end;

function Upvalue(closure: PByte; index: LongInt; wanted: LongInt): PByte;
var v: TValue;
begin
  Result := nil;
  if Copy(PointerAt(PointerAt(closure + CLOSURE_UPVALUES + 8 * index)), v, SizeOf(v)) and (PLongInt(@v[TV_TYPE])^ = wanted) then
    Result := PPointer(@v)^;
end;

function IsID(text: PByte; const id: TID): Boolean;
var t: packed record length: Int64; rest: array[8..TEXT_BODY - 1] of Byte; body: TID; end;
begin
  Result := Copy(text, t, SizeOf(t)) and (t.length = ID_LENGTH) and (CompareByte(t.body, id, ID_LENGTH) = 0);
end;

function InZoo(manager: PByte; entity: Int64; out letters: TLetters): Boolean;
var found: PByte; test: Int64;
begin
  if not Copy(manager, test, SizeOf(test)) then Exit(False);
  { for an unknown animal the game returns an empty record, the same one it returns for entity 0 }
  found := findRecord(manager, entity);
  Result := (found <> findRecord(manager, 0)) and Copy(found + ZOO_GENES, letters, GENES_COUNT)
    and Copy(found + ZOO_COLOR, letters[GENES_COUNT], COLOR_COUNT);
end;

function InTable(table: PByte; const id: TID; out letters: TLetters): Boolean;
var bits, place: PByte; capacity, i: Int64; used: QWord;
begin
  Result := False;
  bits := PointerAt(table + TABLE_PLACES);
  if (bits = nil) or not Copy(table + TABLE_CAPACITY, capacity, SizeOf(capacity)) or (capacity < 64) or (capacity > MOST) or (capacity mod 64 <> 0) then Exit;
  for i := 0 to capacity - 1 do
  begin
    if (i mod 64 = 0) and not Copy(bits + i div 8, used, SizeOf(used)) then Exit;
    if (used shr (i mod 64)) and 1 = 0 then Continue;
    place := bits + capacity div 8 + i * PLACE_SIZE;
    if IsID(PointerAt(place), id) then Exit(Copy(place + PLACE_RECORD + STORED_GENES, letters, SizeOf(letters)));
  end;
end;

function InList(owner: PByte; const id: TID; out letters: TLetters): Boolean;
var rec: PByte; number, i: LongInt;
begin
  Result := False;
  rec := PointerAt(owner + listing.list);
  if (rec = nil) or not Copy(owner + listing.count, number, SizeOf(number)) or (number > MOST) then Exit;
  Inc(rec, listing.rec);
  for i := 1 to number do
  begin
    if IsID(PointerAt(rec + LISTED_ID), id) then Exit(Copy(rec + LISTED_GENES, letters, SizeOf(letters)));
    Inc(rec, listing.size);
  end;
end;

function Pack(letters: PByte; number: LongInt): Int64;
begin
  Result := 0;
  while number > 0 do begin Dec(number); Result := Result shl 2 or letters[number]; end;
end;

function ReadGenes(state: PByte): LongInt;
var
  args, top, closure, code, place: PByte;
  letters: TLetters;
  id: TID;
  results: array[0..2] of Int64;
  kind, i: LongInt;
  found: Boolean;
begin
  Result := 0;
  top := PPointer(state + STATE_TOP)^;
  args := PPointer(PPointer(state + STATE_CALL)^)^ + TV_SIZE;
  if (args + 2 * TV_SIZE > top) or (PLongInt(args + TV_TYPE)^ <> T_LUACLOSURE) then Exit;
  kind := PLongInt(args + TV_SIZE + TV_TYPE)^;

  closure := PPointer(args)^;
  if closure[CLOSURE_COUNT] < 2 then Exit;
  code := Upvalue(closure, 0, T_CFUNCTION);
  place := Upvalue(closure, 1, T_USERDATA);
  if (code = nil) or (place = nil) then Exit;
  if code <> knownCode then Learn(code);
  if knownSource = Unknown then Exit;

  place := PointerAt(place + USERDATA_BODY);
  for i := 0 to High(way) do
    if (place <> nil) and ((i = 0) or (knownSource = Stored)) then place := PointerAt(place + way[i]);
  if place = nil then Exit;

  if knownSource = Zoo then
    found := (kind = T_INTEGER) and InZoo(place, PInt64(args + TV_SIZE)^, letters)
  else
  begin
    if (kind <> T_STRING) or not Copy(PPointer(args + TV_SIZE)^ + STRING_BODY, id, SizeOf(id)) or (id[ID_LENGTH] <> #0) then Exit;
    if knownSource = Stored then found := InTable(place, id, letters) else found := InList(place, id, letters);
  end;
  if not found then Exit;
  for i := 0 to High(letters) do if letters[i] > 3 then Exit;

  results[0] := Pack(@letters[GENES_COUNT], COLOR_COUNT);
  results[1] := Pack(@letters[0], GENES_COUNT div 2);
  results[2] := Pack(@letters[GENES_COUNT div 2], GENES_COUNT div 2);
  for i := 0 to 2 do
  begin
    PInt64(top + i * TV_SIZE)^ := results[i];
    PLongInt(top + i * TV_SIZE + TV_TYPE)^ := T_INTEGER;
  end;
  PPointer(state + STATE_TOP)^ := top + 3 * TV_SIZE;
  Result := 3;
end;

exports ReadGenes;

begin
end.
