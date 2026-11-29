-- ============================================================
-- 02_VIEWS_TRIGGERS_PROCS.sql
-- Oracle XE 12c+
-- Jalankan setelah DDL-ParkirTemu-OracleXE.sql
-- ============================================================

-- VIEW: ketersediaan slot dan tarif aktif per lokasi/jenis kendaraan.
-- Slot TERSEDIA ditampilkan sebagai jumlah slot yang tersedia sekarang,
-- bukan jaminan bebas bentrok pada seluruh rentang waktu reservasi.
CREATE OR REPLACE VIEW V_LOKASI_TERSEDIA AS
SELECT
    lp.lokasi_id,
    lp.nama_lokasi,
    lp.alamat,
    lp.kota,
    lp.latitude,
    lp.longitude,
    jk.jenis_kendaraan_id,
    jk.nama_jenis,
    COUNT(sp.slot_id) AS total_slot,
    SUM(CASE WHEN sp.status_slot = 'TERSEDIA' THEN 1 ELSE 0 END) AS slot_tersedia,
    t.tarif_id,
    t.tarif_per_jam,
    t.tarif_maks_harian,
    t.biaya_reservasi
FROM LOKASI_PARKIR lp
JOIN SLOT_PARKIR sp ON sp.lokasi_id = lp.lokasi_id
JOIN JENIS_KENDARAAN jk ON jk.jenis_kendaraan_id = sp.jenis_kendaraan_id
LEFT JOIN TARIF t
  ON t.lokasi_id = lp.lokasi_id
 AND t.jenis_kendaraan_id = jk.jenis_kendaraan_id
 AND t.berlaku_mulai <= SYSTIMESTAMP
 AND (t.berlaku_sampai IS NULL OR t.berlaku_sampai > SYSTIMESTAMP)
WHERE lp.status_lokasi = 'AKTIF'
  AND sp.status_slot <> 'NONAKTIF'
GROUP BY
    lp.lokasi_id, lp.nama_lokasi, lp.alamat, lp.kota,
    lp.latitude, lp.longitude,
    jk.jenis_kendaraan_id, jk.nama_jenis,
    t.tarif_id, t.tarif_per_jam, t.tarif_maks_harian, t.biaya_reservasi;

-- TRIGGER: log perubahan status reservasi dan update status slot.
-- Untuk diubah_oleh, contoh ini mencatat pemilik reservasi (pengguna_id).
-- Jika aplikasi ingin mencatat aktor (pengelola/admin) yang sebenarnya,
-- gunakan application context atau parameter/procedure khusus untuk actor ID.
CREATE OR REPLACE TRIGGER TRG_LOG_RESERVASI
AFTER UPDATE OF status_reservasi ON RESERVASI
FOR EACH ROW
WHEN (OLD.status_reservasi <> NEW.status_reservasi)
BEGIN
    INSERT INTO LOG_STATUS_RESERVASI (
        reservasi_id, diubah_oleh, status_lama, status_baru, waktu_ubah, catatan
    ) VALUES (
        :NEW.reservasi_id, :NEW.pengguna_id, :OLD.status_reservasi,
        :NEW.status_reservasi, SYSTIMESTAMP, 'Perubahan status otomatis melalui trigger'
    );

    IF :NEW.status_reservasi IN ('DIKONFIRMASI') THEN
        UPDATE SLOT_PARKIR
           SET status_slot = 'TERPESAN'
         WHERE slot_id = :NEW.slot_id;
    ELSIF :NEW.status_reservasi = 'AKTIF' THEN
        UPDATE SLOT_PARKIR
           SET status_slot = 'TERISI'
         WHERE slot_id = :NEW.slot_id;
    ELSIF :NEW.status_reservasi IN ('SELESAI', 'DIBATALKAN', 'KEDALUWARSA') THEN
        UPDATE SLOT_PARKIR
           SET status_slot = 'TERSEDIA'
         WHERE slot_id = :NEW.slot_id
           AND status_slot <> 'NONAKTIF';
    END IF;
END;
/

-- PROCEDURE: membuat reservasi dengan validasi slot, jenis kendaraan,
-- tarif, dan bentrok waktu. COMMIT/ROLLBACK dikelola di procedure.
-- Status awal MENUNGGU_PEMBAYARAN.
CREATE OR REPLACE PROCEDURE SP_BUAT_RESERVASI (
    p_pengguna_id      IN  NUMBER,
    p_kendaraan_id     IN  NUMBER,
    p_slot_id          IN  NUMBER,
    p_tarif_id         IN  NUMBER,
    p_waktu_mulai      IN  TIMESTAMP,
    p_waktu_selesai    IN  TIMESTAMP,
    p_estimasi_biaya   IN  NUMBER,
    p_biaya_reservasi  IN  NUMBER,
    p_kode_reservasi   IN  VARCHAR2,
    p_reservasi_id     OUT NUMBER
)
AS
    v_slot_status      SLOT_PARKIR.status_slot%TYPE;
    v_slot_jenis       SLOT_PARKIR.jenis_kendaraan_id%TYPE;
    v_kendaraan_jenis  KENDARAAN.jenis_kendaraan_id%TYPE;
    v_tarif_lokasi     TARIF.lokasi_id%TYPE;
    v_tarif_jenis      TARIF.jenis_kendaraan_id%TYPE;
    v_slot_lokasi      SLOT_PARKIR.lokasi_id%TYPE;
    v_count            NUMBER;
BEGIN
    IF p_waktu_selesai <= p_waktu_mulai THEN
        RAISE_APPLICATION_ERROR(-20001, 'Waktu selesai harus setelah waktu mulai.');
    END IF;

    IF p_estimasi_biaya < 0 OR p_biaya_reservasi < 0 THEN
        RAISE_APPLICATION_ERROR(-20002, 'Biaya tidak boleh bernilai negatif.');
    END IF;

    -- Lock row slot untuk mengurangi risiko dua booking bersamaan.
    SELECT status_slot, jenis_kendaraan_id, lokasi_id
      INTO v_slot_status, v_slot_jenis, v_slot_lokasi
      FROM SLOT_PARKIR
     WHERE slot_id = p_slot_id
       FOR UPDATE;

    IF v_slot_status <> 'TERSEDIA' THEN
        RAISE_APPLICATION_ERROR(-20003, 'Slot tidak sedang tersedia.');
    END IF;

    SELECT jenis_kendaraan_id
      INTO v_kendaraan_jenis
      FROM KENDARAAN
     WHERE kendaraan_id = p_kendaraan_id
       AND pengguna_id = p_pengguna_id;

    IF v_kendaraan_jenis <> v_slot_jenis THEN
        RAISE_APPLICATION_ERROR(-20004, 'Jenis kendaraan tidak cocok dengan slot.');
    END IF;

    SELECT lokasi_id, jenis_kendaraan_id
      INTO v_tarif_lokasi, v_tarif_jenis
      FROM TARIF
     WHERE tarif_id = p_tarif_id
       AND berlaku_mulai <= SYSTIMESTAMP
       AND (berlaku_sampai IS NULL OR berlaku_sampai > SYSTIMESTAMP);

    IF v_tarif_lokasi <> v_slot_lokasi OR v_tarif_jenis <> v_slot_jenis THEN
        RAISE_APPLICATION_ERROR(-20005, 'Tarif tidak sesuai dengan lokasi/jenis slot.');
    END IF;

    SELECT COUNT(*)
      INTO v_count
      FROM RESERVASI
     WHERE slot_id = p_slot_id
       AND status_reservasi IN ('DIKONFIRMASI', 'AKTIF')
       AND p_waktu_mulai < waktu_selesai
       AND p_waktu_selesai > waktu_mulai;

    IF v_count > 0 THEN
        RAISE_APPLICATION_ERROR(-20006, 'Slot mengalami bentrok waktu reservasi.');
    END IF;

    INSERT INTO RESERVASI (
        kode_reservasi, pengguna_id, kendaraan_id, slot_id, tarif_id,
        waktu_mulai, waktu_selesai, estimasi_biaya, biaya_reservasi,
        status_reservasi, dibuat_pada
    ) VALUES (
        p_kode_reservasi, p_pengguna_id, p_kendaraan_id, p_slot_id, p_tarif_id,
        p_waktu_mulai, p_waktu_selesai, p_estimasi_biaya, p_biaya_reservasi,
        'MENUNGGU_PEMBAYARAN', SYSTIMESTAMP
    )
    RETURNING reservasi_id INTO p_reservasi_id;

    -- Slot ditandai terpesan selama proses pembayaran agar tidak dipilih lagi.
    UPDATE SLOT_PARKIR
       SET status_slot = 'TERPESAN'
     WHERE slot_id = p_slot_id;

    COMMIT;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        ROLLBACK;
        RAISE_APPLICATION_ERROR(-20007, 'Data kendaraan, slot, atau tarif tidak ditemukan/tidak valid.');
    WHEN OTHERS THEN
        ROLLBACK;
        RAISE;
END;
/

-- Catatan implementasi:
-- 1. Procedure melakukan COMMIT; pertimbangkan jika transaction control
--    harus dikelola oleh backend, hapus COMMIT/ROLLBACK di procedure.
-- 2. Trigger di atas mengubah slot saat status reservasi berubah,
--    tetapi slot yang ditandai TERPESAN oleh procedure perlu dibebaskan
--    saat pembayaran gagal/kedaluwarsa melalui perubahan status reservasi.
-- 3. VIEW ini menghitung slot dengan status TERSEDIA saat query dilakukan.
-- 4. Pengecekan bentrok hanya terhadap DIKONFIRMASI dan AKTIF;
--    status MENUNGGU_PEMBAYARAN di-lock lewat status slot TERPESAN.
-- 5. Validasi tambahan untuk slot yang berstatus TERPESAN tetapi booking
--    menunggu payment, serta expiry otomatis, dapat dibuat lewat job/backend.