"""Convert the data of a mysqldump file into a T-SQL script for the SQL Server schema.

Usage: python tools/mysql_dump_to_sqlserver.py <dump.sql> <InitSqlServer migration .cs> <out.sql>
The schema must already exist (dotnet ef database update). Tables and columns missing
from the schema are skipped and listed on stderr.
"""
import re
import sys

ESCAPES = {"0": "\0", "n": "\n", "r": "\r", "t": "\t", "Z": "\x1a", "b": "\b"}


def parse_rows(values):
    """Parse `(1,'a\\'b',NULL),(2,...)` into a list of rows of T-SQL literals."""
    rows, row, i, n = [], None, 0, len(values)
    while i < n:
        c = values[i]
        if c == "(" and row is None:
            row, i = [], i + 1
        elif c == ")" and row is not None:
            rows.append(row)
            row, i = None, i + 1
        elif c in ", \n" or row is None:
            i += 1
        elif c == "'":
            buf, i = [], i + 1
            while values[i] != "'" or values[i + 1 : i + 2] == "'":
                if values[i] == "\\":
                    buf.append(ESCAPES.get(values[i + 1], values[i + 1]))
                    i += 2
                elif values[i] == "'":  # '' inside a string
                    buf.append("'")
                    i += 2
                else:
                    buf.append(values[i])
                    i += 1
            i += 1
            row.append("N'" + "".join(buf).replace("'", "''") + "'")
        else:
            m = re.compile(r"[^,)]+").match(values, i)
            tok = m.group(0).strip()
            bit = re.fullmatch(r"b'([01])'", tok)
            row.append(bit.group(1) if bit else tok)
            i = m.end()
    return rows


def target_schema(migration):
    """{lower table: (Table, {lower col: Col}, has_identity)} from the EF migration."""
    schema = {}
    for m in re.finditer(r'CreateTable\(\s*name: "(\w+)",\s*columns: table => new\s*\{(.*?)\n\s*\},\s*constraints', migration, re.S):
        cols = {c.lower(): c for c in re.findall(r"(\w+) = table\.Column", m.group(2))}
        schema[m.group(1).lower()] = (m.group(1), cols, '"SqlServer:Identity"' in m.group(2))
    return schema


def convert(dump, schema, log=sys.stderr.write):
    dump_cols = {}
    for m in re.finditer(r"CREATE TABLE `(\w+)` \((.*?)\n\)", dump, re.S):
        dump_cols[m.group(1).lower()] = re.findall(r"^\s+`(\w+)`", m.group(2), re.M)

    out, tables = ["SET NOCOUNT ON;", "SET XACT_ABORT ON;", "BEGIN TRANSACTION;"], []
    for m in re.finditer(r"^INSERT INTO `(\w+)` VALUES (.*);$", dump, re.M):
        name = m.group(1).lower()
        if name == "__efmigrationshistory":
            continue
        if name not in schema:
            log(f"skip table {name} (not in schema)\n")
            continue
        table, cols, identity = schema[name]
        src = dump_cols[name]
        keep = [k for k, c in enumerate(src) if c.lower() in cols]
        for c in src:
            if c.lower() not in cols:
                log(f"skip column {name}.{c}\n")
        col_list = ", ".join(f"[{cols[src[k].lower()]}]" for k in keep)
        rows = parse_rows(m.group(2))
        tables.append(table)
        out.append(f"ALTER TABLE [{table}] NOCHECK CONSTRAINT ALL;")
        if identity:
            out.append(f"SET IDENTITY_INSERT [{table}] ON;")
        for start in range(0, len(rows), 500):  # T-SQL allows 1000 rows per VALUES
            chunk = rows[start : start + 500]
            assert all(len(r) == len(src) for r in chunk), f"column count mismatch in {name}"
            values = ",\n".join("(" + ", ".join(r[k] for k in keep) + ")" for r in chunk)
            out.append(f"INSERT INTO [{table}] ({col_list}) VALUES\n{values};")
        if identity:
            out.append(f"SET IDENTITY_INSERT [{table}] OFF;")
        log(f"{table}: {len(rows)} rows\n")
    out += [f"ALTER TABLE [{t}] WITH CHECK CHECK CONSTRAINT ALL;" for t in tables]
    out.append("COMMIT;")
    return "\n".join(out) + "\n"


def self_check():
    rows = parse_rows(r"(1,'it\'s','a\\b\nc',NULL,b'1',2.5),(2,'x,y)','',0,b'0',-1)")
    assert rows == [
        ["1", "N'it''s'", "N'a\\b\nc'", "NULL", "1", "2.5"],
        ["2", "N'x,y)'", "N''", "0", "0", "-1"],
    ], rows


if __name__ == "__main__":
    self_check()
    dump_path, migration_path, out_path = sys.argv[1:4]
    dump = open(dump_path, encoding="utf-8").read()
    schema = target_schema(open(migration_path, encoding="utf-8-sig").read())
    with open(out_path, "w", encoding="utf-8-sig") as f:
        f.write(convert(dump, schema))
