-- ============================================================
-- 04_uji_coba.sql
-- Pengujian integrasi dasar database ParkirTemu | Oracle XE 12c+
-- Jalankan setelah 01_schema.sql, 02_views_triggers_procs.sql,
-- dan 03_seed.sql. Jalankan dengan Run Script (F5) agar DBMS_OUTPUT
-- dan hasil SELECT terlihat.
--
-- Script ini membuat satu reservasi uji dan mengubah statusnya.
-- Kode reservasi dibuat unik agar script dapat dijalankan ulang.
-- ============================================================

SET SERVEROUTPUT ON;

PROMPT ==========================================
PROMPT TEST 1 - Pemeriksaan data seed
PROMPT ==========================================

SELECT 'PENGGUNA' AS tabel, COUNT(*) AS jumlah FROM PENGGUNA
UNION ALL SELECT 'PENGELOLA', COUNT(*) FROM PENGELOLA
UNION ALL SELECT 'KENDARAAN', COUNT(*) FROM KENDARAAN
UNION ALL SELECT 'LOKASI_PARKIR', COUNT(*) FROM LOKASI_PARKIR
UNION ALL SELECT 'SLOT_PARKIR', COUNT(*) FROM SLOT_PARKIR
UNION ALL SELECT 'TARIF', COUNT(*) FROM TARIF;

PROMPT ==========================================
PROMPT TEST 2 - Pemeriksaan VIEW lokasi tersedia
PROMPT ==========================================

SELECT lokasi_id, nama_lokasi, nama_jenis, total_slot, slot_tersedia,
       tarif_per_jam, latitude, longitude
FROM V_LOKASI_TERSEDIA
ORDER BY nama_lokasi, nama_jenis;

PROMPT ==========================================
PROMPT TEST 3 - Membuat satu reservasi melalui procedure
PROMPT ==========================================

DECLARE
    v_pengguna_id   PENGGUNA.pengguna_id%TYPE;
    v_kendaraan_id  KENDARAAN.kendaraan_id%TYPE;
    v_slot_id       SLOT_PARKIR.slot_id%TYPE;
    v_tarif_id      TARIF.tarif_id%TYPE;
    v_reservasi_id  RESERVASI.reservasi_id%TYPE;
    v_kode          VARCHAR2(40);
    v_status_slot   SLOT_PARKIR.status_slot%TYPE;
    v_status_res    RESERVASI.status_reservasi%TYPE;
BEGIN
    SELECT pengguna_id INTO v_pengguna_id
    FROM PENGGUNA WHERE email = 'andi.demo@parkirtemu.test';

    SELECT kendaraan_id INTO v_kendaraan_id
    FROM KENDARAAN WHERE plat_nomor = 'BL 1234 AA';

    SELECT sp.slot_id INTO v_slot_id
    FROM SLOT_PARKIR sp
    JOIN LOKASI_PARKIR lp ON lp.lokasi_id = sp.lokasi_id
    JOIN JENIS_KENDARAAN jk ON jk.jenis_kendaraan_id = sp.jenis_kendaraan_id
    WHERE lp.nama_lokasi = 'Parkir Demo Baiturrahman'
      AND jk.nama_jenis = 'Motor'
      AND sp.kode_slot = 'M-1';

    SELECT t.tarif_id INTO v_tarif_id
    FROM TARIF t
    JOIN LOKASI_PARKIR lp ON lp.lokasi_id = t.lokasi_id
    JOIN JENIS_KENDARAAN jk ON jk.jenis_kendaraan_id = t.jenis_kendaraan_id
    WHERE lp.nama_lokasi = 'Parkir Demo Baiturrahman'
      AND jk.nama_jenis = 'Motor'
      AND t.berlaku_mulai <= SYSTIMESTAMP
      AND (t.berlaku_sampai IS NULL OR t.berlaku_sampai > SYSTIMESTAMP);

    v_kode := 'TEST-' || TO_CHAR(SYSTIMESTAMP,'YYYYMMDDHH24MISSFF3');

    SP_BUAT_RESERVASI(
        p_pengguna_id     => v_pengguna_id,
        p_kendaraan_id    => v_kendaraan_id,
        p_slot_id         => v_slot_id,
        p_tarif_id        => v_tarif_id,
        p_waktu_mulai     => SYSTIMESTAMP + INTERVAL '1' DAY,
        p_waktu_selesai   => SYSTIMESTAMP + INTERVAL '2' DAY,
        p_estimasi_biaya  => 4000,
        p_biaya_reservasi => 1000,
        p_kode_reservasi  => v_kode,
        p_reservasi_id    => v_reservasi_id
    );

    SELECT status_slot INTO v_status_slot
    FROM SLOT_PARKIR WHERE slot_id = v_slot_id;

    SELECT status_reservasi INTO v_status_res
    FROM RESERVASI WHERE reservasi_id = v_reservasi_id;

    IF v_status_slot <> 'TERPESAN' OR v_status_res <> 'MENUNGGU_PEMBAYARAN' THEN
        RAISE_APPLICATION_ERROR(-20101, 'Hasil awal reservasi tidak sesuai harapan.');
    END IF;

    DBMS_OUTPUT.PUT_LINE('PASS: reservasi dibuat. ID=' || v_reservasi_id ||
                         ', kode=' || v_kode);
    DBMS_OUTPUT.PUT_LINE('PASS: status awal reservasi=' || v_status_res ||
                         ', status slot=' || v_status_slot);

    -- Simpan ID dan kode pengujian pada DBMS_OUTPUT untuk referensi.
    DBMS_OUTPUT.PUT_LINE('ID_RESERVASI_UJI=' || v_reservasi_id);
END;
/

PROMPT ==========================================
PROMPT TEST 4 - Pengujian TRIGGER dan audit trail
PROMPT ==========================================

-- Ambil reservasi uji paling baru berdasarkan prefix TEST-.
-- Ubah status bertahap agar trigger mencatat log dan memperbarui slot.
DECLARE
    v_id       RESERVASI.reservasi_id%TYPE;
    v_slot_id  RESERVASI.slot_id%TYPE;
    v_log_cnt  NUMBER;
    v_status   SLOT_PARKIR.status_slot%TYPE;
BEGIN
    SELECT reservasi_id, slot_id INTO v_id, v_slot_id
    FROM (
        SELECT reservasi_id, slot_id
        FROM RESERVASI
        WHERE kode_reservasi LIKE 'TEST-%'
        ORDER BY reservasi_id DESC
    )
    WHERE ROWNUM = 1;

    UPDATE RESERVASI SET status_reservasi = 'DIKONFIRMASI'
    WHERE reservasi_id = v_id;

    SELECT status_slot INTO v_status FROM SLOT_PARKIR WHERE slot_id = v_slot_id;
    IF v_status <> 'TERPESAN' THEN
        RAISE_APPLICATION_ERROR(-20102, 'Trigger gagal mengatur slot TERPESAN.');
    END IF;

    UPDATE RESERVASI SET status_reservasi = 'AKTIF'
    WHERE reservasi_id = v_id;

    SELECT status_slot INTO v_status FROM SLOT_PARKIR WHERE slot_id = v_slot_id;
    IF v_status <> 'TERISI' THEN
        RAISE_APPLICATION_ERROR(-20103, 'Trigger gagal mengatur slot TERISI.');
    END IF;

    UPDATE RESERVASI SET status_reservasi = 'SELESAI'
    WHERE reservasi_id = v_id;

    SELECT status_slot INTO v_status FROM SLOT_PARKIR WHERE slot_id = v_slot_id;
    IF v_status <> 'TERSEDIA' THEN
        RAISE_APPLICATION_ERROR(-20104, 'Trigger gagal mengembalikan slot TERSEDIA.');
    END IF;

    SELECT COUNT(*) INTO v_log_cnt
    FROM LOG_STATUS_RESERVASI WHERE reservasi_id = v_id;

    IF v_log_cnt <> 3 THEN
        RAISE_APPLICATION_ERROR(-20105, 'Jumlah log perubahan status tidak sesuai.');
    END IF;

    DBMS_OUTPUT.PUT_LINE('PASS: trigger memperbarui status slot sesuai perubahan status.');
    DBMS_OUTPUT.PUT_LINE('PASS: ' || v_log_cnt || ' baris audit tercatat.');
    COMMIT;
END;
/

PROMPT ==========================================
PROMPT TEST 5 - Pemeriksaan hasil reservasi dan log
PROMPT ==========================================

SELECT r.reservasi_id, r.kode_reservasi, r.status_reservasi,
       sp.kode_slot, sp.status_slot
FROM RESERVASI r
JOIN SLOT_PARKIR sp ON sp.slot_id = r.slot_id
WHERE r.kode_reservasi LIKE 'TEST-%'
ORDER BY r.reservasi_id DESC;

SELECT l.log_id, l.reservasi_id, l.status_lama, l.status_baru,
       l.waktu_ubah, l.catatan
FROM LOG_STATUS_RESERVASI l
JOIN RESERVASI r ON r.reservasi_id = l.reservasi_id
WHERE r.kode_reservasi LIKE 'TEST-%'
ORDER BY l.log_id;

PROMPT ==========================================
PROMPT TEST 6 - Pemeriksaan struktur objek
PROMPT ==========================================

SELECT object_name, object_type, status
FROM USER_OBJECTS
WHERE object_name IN ('V_LOKASI_TERSEDIA',
                      'TRG_LOG_RESERVASI',
                      'SP_BUAT_RESERVASI')
ORDER BY object_type, object_name;

PROMPT ==========================================
PROMPT PENGUJIAN DASAR SELESAI
PROMPT Periksa seluruh output PASS dan status VALID.
PROMPT Catatan: test ini belum menguji skenario gagal/bentrok
PROMPT maupun pembayaran gagal/kedaluwarsa.
PROMPT ==========================================