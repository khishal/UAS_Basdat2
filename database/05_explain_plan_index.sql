-- ============================================
-- EXPLAIN PLAN PARKIRTEMU
-- KONDISI SEBELUM INDEX
-- ============================================

-- 1. Hapus index yang akan diuji
DROP INDEX IX_RESERVASI_PENGGUNA;

-- 2. Kumpulkan statistik tabel
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        USER,
        'RESERVASI',
        CASCADE => TRUE
    );
END;

-- 3. Analisis rencana eksekusi
EXPLAIN PLAN
SET STATEMENT_ID = 'PARKIRTEMU_SEBELUM'
FOR
SELECT /*+ INDEX(r IX_RESERVASI_PENGGUNA) */
       r.reservasi_id,
       r.kode_reservasi,
       r.status_reservasi
FROM RESERVASI r
WHERE r.pengguna_id = (
    SELECT pengguna_id
    FROM PENGGUNA
    WHERE email = 'andi.demo@parkirtemu.test'
);

-- 4. Tampilkan execution plan
SELECT *
FROM TABLE(
    DBMS_XPLAN.DISPLAY(
        NULL,
        'PARKIRTEMU_SEBELUM',
        'TYPICAL'
    )
);


-- ============================================
-- EXPLAIN PLAN PARKIRTEMU
-- KONDISI SESUDAH INDEX
-- ============================================

-- 1. Buat kembali index
CREATE INDEX IX_RESERVASI_PENGGUNA
ON RESERVASI (PENGGUNA_ID);

-- 2. Kumpulkan statistik tabel dan index
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(
        USER,
        'RESERVASI',
        CASCADE => TRUE
    );
END;

-- 3. Analisis rencana eksekusi
EXPLAIN PLAN
SET STATEMENT_ID = 'PARKIRTEMU_SESUDAH'
FOR
SELECT /*+ INDEX(r IX_RESERVASI_PENGGUNA) */
       r.reservasi_id,
       r.kode_reservasi,
       r.status_reservasi
FROM RESERVASI r
WHERE r.pengguna_id = (
    SELECT pengguna_id
    FROM PENGGUNA
    WHERE email = 'andi.demo@parkirtemu.test'
);

-- 4. Tampilkan execution plan
SELECT *
FROM TABLE(
    DBMS_XPLAN.DISPLAY(
        NULL,
        'PARKIRTEMU_SESUDAH',
        'TYPICAL'
    )
);