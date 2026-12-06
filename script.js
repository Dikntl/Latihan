document.addEventListener("DOMContentLoaded", function () {
  const semuaKunci = document.querySelectorAll(".jawaban, .answer");

  // Ubah teks menjadi format pembanding:
  // huruf kecil, tanpa tanda baca, dan tanpa spasi berlebih.
  function normalisasi(teks) {
    return teks
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");
  }

  // Menghitung jumlah perubahan karakter minimum.
  function jarakEdit(a, b) {
    const dp = Array.from(
      { length: a.length + 1 },
      () => Array(b.length + 1).fill(0)
    );

    for (let i = 0; i <= a.length; i++) dp[i][0] = i;
    for (let j = 0; j <= b.length; j++) dp[0][j] = j;

    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const biaya = a[i - 1] === b[j - 1] ? 0 : 1;

        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + biaya
        );
      }
    }

    return dp[a.length][b.length];
  }

  // Membandingkan jawaban. Teks panjang boleh memiliki typo ringan.
  function apakahCocok(teksA, teksB) {
    const a = normalisasi(teksA);
    const b = normalisasi(teksB);

    if (!a || !b) return false;
    if (a === b) return true;

    // Jangan gunakan toleransi typo untuk jawaban pendek.
    if (Math.min(a.length, b.length) < 8) return false;

    const jarak = jarakEdit(a, b);
    const persentase = 1 - jarak / Math.max(a.length, b.length);

    return persentase >= 0.92;
  }

  semuaKunci.forEach(function (elemen) {
    const teksKunci = elemen.textContent.trim();

    // Cari soal yang menaungi jawaban dan daftar pilihannya.
    const item = elemen.closest(".item") || elemen.parentElement;
    const pilihan = item ? item.querySelectorAll(".pilihan li") : [];

    // Untuk pilihan ganda, cari opsi yang paling cocok dengan kunci.
    let indeksBenar = -1;
    let jawabanTampilan = teksKunci;

    if (pilihan.length > 0) {
      let skorTerbaik = Infinity;
      const kunciNormal = normalisasi(teksKunci);

      pilihan.forEach(function (opsi, indeks) {
        const teksOpsi = opsi.textContent.trim();
        const opsiNormal = normalisasi(teksOpsi);
        const jarak = jarakEdit(kunciNormal, opsiNormal);
        const skor = jarak / Math.max(kunciNormal.length, opsiNormal.length, 1);

        if (apakahCocok(teksOpsi, teksKunci) && skor < skorTerbaik) {
          skorTerbaik = skor;
          indeksBenar = indeks;
          jawabanTampilan = teksOpsi;
        }
      });
    }

    // Buat input jawaban.
    const area = document.createElement("div");
    area.className = "answer-box";

    const input = document.createElement("input");
    input.type = "text";
    input.autocomplete = "off";
    input.placeholder = pilihan.length
      ? "Masukkan A, B, C, D, E atau jawaban..."
      : "Masukkan jawaban...";

    const tombol = document.createElement("button");
    tombol.type = "button";
    tombol.textContent = "Periksa";

    const hasil = document.createElement("p");
    hasil.className = "hasil";
    hasil.setAttribute("aria-live", "polite");

    function periksaJawaban() {
      const jawabanUser = input.value.trim();

      if (jawabanUser === "") {
        hasil.textContent = "Isi jawaban terlebih dahulu!";
        hasil.className = "hasil salah";
        return;
      }

      let benar = false;

      // MODE PILIHAN GANDA
      if (pilihan.length > 0 && /^[a-e]$/i.test(jawabanUser)) {
        const indeksInput = jawabanUser.toLowerCase().charCodeAt(0) - 97;

        // Huruf pilihan dibandingkan dengan opsi yang cocok dengan kunci.
        if (indeksBenar !== -1 && indeksInput === indeksBenar) {
          benar = true;
        }
      } else {
        // MODE JAWABAN TEKS / URAIAN
        benar = apakahCocok(jawabanUser, teksKunci);
      }

      if (benar) {
        hasil.textContent = "✓ Benar!";
        hasil.className = "hasil benar";
      } else {
        hasil.textContent = "✗ Salah! Jawaban yang benar: " + jawabanTampilan;
        hasil.className = "hasil salah";
      }
    }

    tombol.addEventListener("click", periksaJawaban);

    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        periksaJawaban();
      }
    });

    area.append(input, tombol);

    // Sembunyikan kunci jawaban asli dan tampilkan kolom latihan.
    elemen.replaceWith(area);
    area.after(hasil);
  });
});
