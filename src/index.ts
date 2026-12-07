import * as readline from "readline";
//digunakan untuk mengimpor module readline dari node.js, yang memungkinkan program membaca input dari pengguna

// Bikin "rl" buat baca ketikan (input) dan nampilin tulisan (output) di terminal
const rl = readline.createInterface({
  input: process.stdin, // input datang dari keyboard
  output: process.stdout, // output keluar ke layar terminal
});

// BAGIAN B: STRUKTUR DATA (BENTUK DATA) DAN DATA AWAL

// Menu: bentuk data untuk 1 menu di kantin, bisa makanan atau minuman.
// Jadi tiap menu pasti punya id, nama, kategori, harga, stok, dan status tersedia.
interface Menu {
  id: string; // kode menu biar tidak ketuker, contoh "M001"
  nama: string; // nama menunya, contoh "Nasi Goreng"
  kategori: string; // jenis menunya: "Makanan" atau "Minuman"
  harga: number; // harga 1 porsi (rupiah)
  stok: number; // sisa porsi yang masih ada
  tersedia: boolean; // true kalau menu masih dijual, false kalau tidak dijual
}

// ItemKeranjang: 1 baris isi keranjang, misalnya "Es Teh 2 gelas".
// Isinya menu yang dipilih, berapa banyak, dan harganya (subtotal).
interface ItemKeranjang {
  menu: Menu; // menu yang dipesan (ambil dari daftarMenu)
  jumlah: number; // berapa porsi yang dipesan
  subtotal: number; // harga menu dikali jumlah
}

// Transaksi: catatan 1 kali belanja, nanti dipakai buat nulis struk
interface Transaksi {
  nomor: number; // nomor urut transaksi
  keranjang: ItemKeranjang[]; // semua menu yang dibeli di transaksi ini
  total: number; // total belanja sebelum diskon
  diskon: number; // diskon dalam bentuk desimal (0.15 artinya 15%)
  totalBayar: number; // total yang harus dibayar setelah diskon
  metodeBayar: string; // dibayar pakai apa (Tunai, QRIS, atau Debit)
  kembalian: number; // uang kembalian
  poin: number; // poin yang didapat kalau pembeli member
  status: string; // status transaksi, selalu LUNAS karena struk baru dicetak kalau sudah bayar
}

// Data awal menu. Ini array yang isinya banyak objek menu (makanan dan minuman).
// Pakai const karena arraynya tidak diganti, tapi isinya tetap boleh ditambah atau diubah.
const daftarMenu: Menu[] = [
  { id: "M001", nama: "Nasi Goreng", kategori: "Makanan", harga: 15000, stok: 20, tersedia: true }, // makanan pertama
  { id: "M002", nama: "Mie Ayam", kategori: "Makanan", harga: 12000, stok: 20, tersedia: true }, // makanan kedua
  { id: "M003", nama: "Es Teh", kategori: "Minuman", harga: 5000, stok: 20, tersedia: true }, // minuman pertama
  { id: "M004", nama: "Air Mineral", kategori: "Minuman", harga: 3000, stok: 20, tersedia: true }, // minuman kedua
  { id: "M005", nama: "Ayam Geprek", kategori: "Makanan", harga: 18000, stok: 15, tersedia: true }, // makanan ketiga
  { id: "M006", nama: "Soto Ayam", kategori: "Makanan", harga: 14000, stok: 0, tersedia: false }, // stok kosong, buat ngetes menu tidak tersedia
];

// ATURAN TOKO (pakai const karena nilainya tetap, tidak berubah-ubah)
const maksJumlah: number = 20; // paling banyak beli 20 porsi per menu
const batasDiskon: number = 50000; // belanja minimal segini baru dapat diskon
const poinTambahan: number = 10; // poin yang didapat member tiap transaksi
const daftarPecahan: number[] = [100000, 50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50]; // pecahan uang buat nampilin rincian kembalian

// DATA SELAMA PROGRAM JALAN (pakai let karena nilainya terus berubah)
let jumlahTransaksi: number = 0; // sudah berapa transaksi yang selesai
let totalPendapatan: number = 0; // total uang yang masuk dari transaksi yang lunas
let totalPoin: number = 0; // total poin member yang terkumpul

// BAGIAN C: FUNGSI BANTU (INPUT, TAMPILAN, PENCARIAN)

// Fungsi buat nanya sesuatu ke pengguna lalu mengembalikan jawabannya (berupa string).
// Spasi di depan dan belakang jawaban dibuang biar rapi.
function tanya(pertanyaan: string): Promise<string> {
  return new Promise<string>((selesai) => {
    // Tampilkan pertanyaan, lalu tunggu pengguna ngetik dan tekan Enter
    rl.question(pertanyaan, (jawaban: string) => {
      selesai(jawaban.trim()); // kirim balik jawaban yang sudah dirapikan
    });
  });
}

// Fungsi buat nanya teks yang tidak boleh kosong.
// Kalau pengguna cuma tekan Enter (kosong), ditanya lagi sampai diisi.
// namaKolom dipakai buat pesan error, contoh "Nama menu".
async function bacaTeksWajib(pertanyaan: string, namaKolom: string): Promise<string> {
    // ulangi terus sampai pengguna mengetik sesuatu
    while (true) {
        const jawaban: string = await tanya(pertanyaan); // ambil ketikan pengguna
        // if : untuk mengecek jawabannya kosonga atau tidak
        if (jawaban === "") {
            console.log("Pesan eror: " + namaKolom + " tidak boleh kosong.");
        } else {
            return jawaban; // sudah terisi, kasih balik jawabnnya
        }
    }
}

// Fungsi buat nanya angka bulat yang valid, minimal sebesar "minimal".
// Yang dicek: tidak kosong, bukan huruf (NaN), bukan pecahan, tidak negatif, dan tidak di bawah minimal.
// Kalau salah, muncul pesan error lalu ditanya lagi, programnya tidak berhenti.
async function bacaAngkaBulat(pertanyaan: string, namaKolom: string, minimal: number): Promise<number> {
  // Ulangi terus sampai pengguna mengetik angka yang benar
  while (true) {
    const jawaban: string = await tanya(pertanyaan); // ambil ketikan pengguna
    // IF (nested): cek satu per satu, mulai dari yang paling dasar
    if (jawaban === "") {
      // Dicek paling awal karena Number("") hasilnya 0 dan bisa lolos tanpa sengaja
      console.log("Pesan error: " + namaKolom + " tidak boleh kosong.");
    } else {
      const angka: number = Number(jawaban); // ubah tulisan jadi angka
      if (Number.isNaN(angka)) {
        // Yang diketik bukan angka, contoh "abc"
        console.log("Pesan error: " + namaKolom + " harus berupa angka.");
      } else if (angka % 1 !== 0) {
        // Ada komanya, contoh 2.5
        console.log("Pesan error: " + namaKolom + " harus bilangan bulat.");
      } else if (angka < 0) {
        // Angka negatif, contoh -5000
        console.log("Pesan error: " + namaKolom + " tidak boleh negatif.");
      } else if (angka < minimal) {
        // Angkanya masih di bawah batas minimal
        console.log("Pesan error: " + namaKolom + " minimal " + minimal + ".");
      } else {
        return angka; // semua pengecekan lolos, kasih balik angkanya
      }
    }
  }
}

// Fungsi buat bikin garis pemisah, misalnya "=====" sepanjang sekian karakter.
// Dibuat pakai perulangan for.
function buatGaris(panjang: number, simbol: string): string {
  let garis: string = ""; // awalnya garisnya kosong
  // Ulangi sebanyak "panjang", tiap putaran tambah satu simbol
  for (let i = 0; i < panjang; i++) {
    garis += simbol; // tambah simbol ke belakang garis (operator +=)
  }
  return garis; // kasih balik garis yang sudah jadi
}

// Fungsi buat ngubah angka jadi tulisan rupiah, contoh 15000 jadi "Rp15.000"
function formatRupiah(angka: number): string {
  return "Rp" + angka.toLocaleString("id-ID"); // titik pemisah ribuan ikut format Indonesia
}

// Arrow function buat ngitung subtotal = harga dikali jumlah
const hitungSubtotal = (harga: number, jumlah: number): number => harga * jumlah;

// Fungsi buat nyari 1 menu di daftarMenu berdasarkan id-nya.
// Hasilnya bisa Menu (ketemu) atau undefined (tidak ketemu).
// Huruf besar atau kecil tidak masalah, jadi "m001" tetap ketemu.
function cariMenuById(id: string): Menu | undefined {
  return daftarMenu.find((menu: Menu) => menu.id === id.trim().toUpperCase());
}

// Fungsi buat nampilin daftar menu (makanan dan minuman) yang bisa dipesan.
// Tidak butuh parameter dan tidak mengembalikan apa-apa (void).
function tampilPilihanMenu(): void {
  console.log(""); // baris kosong biar tampilannya tidak dempet
  console.log(buatGaris(60, "=")); // garis atas
  console.log("DAFTAR MENU KANTIN"); // judul
  console.log(buatGaris(60, "=")); // garis bawah judul
  // Ambil menu satu per satu dari daftarMenu pakai for...of
  for (const menu of daftarMenu) {
    // Kalau tersedia tulis "Tersedia", kalau tidak tulis "Habis"
    const keterangan: string = menu.tersedia ? "Tersedia" : "Habis";
    // Tampilkan 1 baris data menu: id, nama, kategori, harga, stok, dan keterangan
    console.log(
      menu.id + " | " + menu.nama.padEnd(12) + " | " + menu.kategori.padEnd(8) +
      " | " + formatRupiah(menu.harga).padEnd(9) + " | stok " + menu.stok + " | " + keterangan
    );
  }
  console.log(buatGaris(60, "-")); // garis penutup daftar
}

// Fungsi buat ngejumlahin semua subtotal di keranjang, hasilnya total belanja
function hitungTotalKeranjang(keranjang: ItemKeranjang[]): number {
  let total: number = 0; // mulai dari 0
  // Ambil isi keranjang satu per satu
  for (const item of keranjang) {
    total += item.subtotal; // tambahkan subtotal tiap baris ke total
  }
  return total; // kasih balik totalnya
}

// Fungsi buat ngitung ada berapa porsi semuanya di keranjang
function hitungTotalPorsi(keranjang: ItemKeranjang[]): number {
  let porsi: number = 0; // mulai dari 0
  // Pakai forEach: jalan ke tiap baris keranjang
  keranjang.forEach((item: ItemKeranjang) => {
    porsi += item.jumlah; // tambahkan jumlah porsi tiap baris
  });
  return porsi; // kasih balik jumlah porsinya
}

// Fungsi buat nampilin isi keranjang dan total sementaranya (void)
function tampilKeranjang(keranjang: ItemKeranjang[]): void {
  console.log("--- Isi keranjang ---");
  // Tampilkan tiap menu di keranjang beserta jumlah dan subtotalnya
  for (const item of keranjang) {
    console.log(item.menu.nama + " x" + item.jumlah + " = " + formatRupiah(item.subtotal));
  }
  // Tampilkan total sementara dari semua isi keranjang
  console.log("Total sementara: " + formatRupiah(hitungTotalKeranjang(keranjang)));
}

// BAGIAN E: KERANGKA FITUR CRUD DAN SEARCH (NANTI DIISI DI PROGRESS BERIKUTNYA)

// Fungsi buat pesan sementara untuk fitur yang belum dikerjakan (void)
function fiturBelumTersedia(namaFitur: string, progress: number): void {
  console.log("Fitur " + namaFitur + " belum tersedia, akan dikerjakan pada Progress " + progress + ".");
}

// CREATE (PROGRESS 3): TAMBAH MENU BARU
// Bagian ini isinya fungsi buat ngecek data menu baru sebelum disimpan
// Fungsi buat ngecek ID sudah dipakai menu lain atau belum.
// true = sudah dipakai, false = masih bebas. Huruf besar atau kecil dianggap sama.
function idSudahDipakai(id: string): boolean {
  return cariMenuById(id) !== undefined; // kalau ketemu berarti ID sudah dipakai
}

// Fungsi buat nanya ID menu baru sampai ID-nya valid.
// Hasilnya ID (huruf besar), atau undefined kalau pengguna ketik 0 buat batal.
async function bacaIdBaru(): Promise<string | undefined> {
  // Ulangi terus sampai ID-nya valid atau pengguna membatalkan
  while (true) {
    const jawaban: string = await tanya("ID menu (0 = batal)      : "); // ambil ketikan pengguna
    // IF (rantai if / else if): cek ID dari yang paling dasar
    if (jawaban === "0") {
      return undefined; // pengguna batal, tidak jadi tambah menu
    } else if (jawaban === "") {
      console.log("Pesan error: ID tidak boleh kosong.");
    } else if (jawaban.includes(" ")) {
      console.log("Pesan error: ID tidak boleh mengandung spasi.");
    } else if (idSudahDipakai(jawaban)) {
      console.log("Pesan error: ID " + jawaban.toUpperCase() + " sudah dipakai, coba ID lain.");
    } else {
      return jawaban.toUpperCase(); // ID valid, disimpan dengan huruf besar biar seragam
    }
  }
}

// Fungsi buat milih kategori menu (Makanan atau Minuman).
// Dipilih pakai angka supaya tidak ada salah ketik seperti "Makananan".
async function bacaKategori(): Promise<string> {
  // Ulangi terus sampai pilihannya 1 atau 2
  while (true) {
    console.log("Kategori: 1. Makanan  2. Minuman");
    const jawaban: string = await tanya("Pilih kategori (1/2)    : ");
    // IF (rantai if / else if): cocokkan jawaban dengan pilihan yang ada
    if (jawaban === "1") {
      return "Makanan";
    } else if (jawaban === "2") {
      return "Minuman";
    } else {
      console.log("Pesan error: pilihan kategori hanya 1 atau 2.");
    }
  }
}

// Fungsi buat nanya pertanyaan y/n. Hasilnya true kalau y, false kalau n.
// Jawaban selain y atau n ditolak, lalu ditanya lagi.
async function bacaYaTidak(pertanyaan: string): Promise<boolean> {
  // Ulangi terus sampai jawabannya y atau n
  while (true) {
    const jawaban: string = (await tanya(pertanyaan)).toLowerCase(); // huruf besar atau kecil sama saja
    // IF (rantai if / else if): y berarti ya, n berarti tidak
    if (jawaban === "y") {
      return true;
    } else if (jawaban === "n") {
      return false;
    } else {
      console.log("Pesan error: jawab dengan y atau n.");
    }
  }
}

// Fungsi utama fitur Create: nanya semua data menu baru, lalu menyimpannya ke daftarMenu.
// Dipanggil dari menu utama pilihan 1.
async function tambahMenu(): Promise<void> {
  console.log("");
  console.log(buatGaris(40, "="));
  console.log("TAMBAH MENU BARU");
  console.log(buatGaris(40, "="));

  // Tanya ID dulu. Kalau pengguna ketik 0, fitur ini dibatalkan
  const id: string | undefined = await bacaIdBaru();
  // IF: cek apakah pengguna membatalkan
  if (id === undefined) {
    console.log("Tambah menu dibatalkan.");
    return; // balik ke menu utama
  }

  // Tanya data lainnya, tiap kolom dicek dulu sebelum diterima
  const nama: string = await bacaTeksWajib("Nama menu                : ", "Nama menu");
  const kategori: string = await bacaKategori();
  const harga: number = await bacaAngkaBulat("Harga (rupiah)           : ", "Harga", 1); // harga minimal 1
  const stok: number = await bacaAngkaBulat("Stok                      : ", "Stok", 0); // stok boleh 0
  const tersedia: boolean = await bacaYaTidak("Tersedia dijual (y/n)    : ");

  // Susun data jadi 1 objek menu baru
  const menuBaru: Menu = {
    id: id, // kode menu
    nama: nama, // nama menu
    kategori: kategori, // Makanan atau Minuman
    harga: harga, // harga per porsi
    stok: stok, // jumlah stok awal
    tersedia: tersedia, // true kalau dijual
  };

  // Masukkan menu baru ke bagian paling belakang array daftarMenu
  daftarMenu.push(menuBaru);

  // Kabari pengguna kalau menunya sudah masuk
  console.log("");
  console.log("Menu berhasil ditambahkan:");
  console.log("  ID        : " + menuBaru.id);
  console.log("  Nama      : " + menuBaru.nama);
  console.log("  Kategori  : " + menuBaru.kategori);
  console.log("  Harga     : " + formatRupiah(menuBaru.harga));
  console.log("  Stok      : " + menuBaru.stok);
  console.log("  Status    : " + (menuBaru.tersedia ? "Tersedia" : "Tidak dijual"));
  console.log("Jumlah menu sekarang: " + daftarMenu.length);
}

// READ (PROGRESS 4): LIHAT MENU
// Bagian ini isinya fungsi buat nampilin semua menu dan detail 1 menu

// Fungsi buat nampilin SEMUA menu dalam bentuk tabel yang rapi (void).
// Kalau datanya masih kosong, tampilkan pesan khusus lalu berhenti.
function tampilSemuaMenu(): void {
  // IF: cek dulu datanya kosong atau tidak
  if (daftarMenu.length === 0) {
    console.log("Data menu masih kosong, tambah menu dulu lewat menu 1.");
    return; // tidak ada yang ditampilkan, balik ke menu lihat
  }
  console.log(""); // baris kosong biar tampilannya tidak dempet
  console.log(buatGaris(75, "=")); // garis atas
  console.log("DAFTAR SEMUA MENU"); // judul
  console.log(buatGaris(75, "=")); // garis bawah judul
  // Judul kolom, lebarnya sama dengan baris data di bawahnya
  console.log(
    "No".padEnd(3) + " | " + "ID".padEnd(6) + " | " + "Nama".padEnd(14) + " | " + "Kategori".padEnd(8) +
    " | " + "Harga".padEnd(10) + " | " + "Stok".padEnd(4) + " | Status"
  );
  console.log(buatGaris(75, "-")); // garis pemisah judul kolom dan data
  let nomor: number = 1; // nomor urut baris, mulai dari 1
  // Ambil menu satu per satu dari daftarMenu pakai for...of
  for (const menu of daftarMenu) {
    // Kalau tersedia tulis "Tersedia", kalau tidak tulis "Tidak dijual"
    const keterangan: string = menu.tersedia ? "Tersedia" : "Tidak dijual";
    // Tampilkan 1 baris data menu: nomor, id, nama, kategori, harga, stok, dan keterangan
    console.log(
      String(nomor).padEnd(3) + " | " + menu.id.padEnd(6) + " | " + menu.nama.padEnd(14) + " | " +
      menu.kategori.padEnd(8) + " | " + formatRupiah(menu.harga).padEnd(10) + " | " +
      String(menu.stok).padEnd(4) + " | " + keterangan
    );
    nomor += 1; // naik 1 buat baris berikutnya (operator +=)
  }
  console.log(buatGaris(75, "-")); // garis penutup tabel
  console.log("Jumlah menu: " + daftarMenu.length); // berapa menu yang ada sekarang
}

// Fungsi buat nampilin DETAIL 1 menu berdasarkan ID yang diketik pengguna (void).
// Pencarian memakai cariMenuById() yang di dalamnya pakai find.
async function tampilDetailMenu(): Promise<void> {
  // IF: kalau datanya kosong, tidak ada yang bisa dicari
  if (daftarMenu.length === 0) {
    console.log("Data menu masih kosong, tambah menu dulu lewat menu 1.");
    return; // balik ke menu lihat
  }
  // Tanya ID sampai tidak kosong (ketik 0 kalau batal)
  const idCari: string = await bacaTeksWajib("ID menu (0 = batal)      : ", "ID menu");
  // IF: pengguna membatalkan
  if (idCari === "0") {
    console.log("Lihat detail dibatalkan.");
    return; // balik ke menu lihat
  }
  // Cari menu yang ID-nya sama, hasilnya Menu (ketemu) atau undefined (tidak ketemu)
  const menu: Menu | undefined = cariMenuById(idCari);
  // IF: ID tidak ada di daftarMenu
  if (menu === undefined) {
    console.log("Pesan error: menu dengan ID \"" + idCari.toUpperCase() + "\" tidak ditemukan.");
    return; // balik ke menu lihat
  }
  // ID ketemu: tampilkan semua data menunya
  console.log("");
  console.log("Detail menu:");
  console.log("  ID        : " + menu.id);
  console.log("  Nama      : " + menu.nama);
  console.log("  Kategori  : " + menu.kategori);
  console.log("  Harga     : " + formatRupiah(menu.harga));
  console.log("  Stok      : " + menu.stok);
  console.log("  Status    : " + (menu.tersedia ? "Tersedia" : "Tidak dijual"));
}

// Fungsi submenu fitur Read: pengguna pilih lihat semua menu atau detail 1 menu.
// Muter terus sampai pengguna pilih 0 (kembali ke menu utama).
// Dipanggil dari menu utama pilihan 2.
async function lihatMenu(): Promise<void> {
  let lanjut: boolean = true; // true = submenu masih jalan, false = mau kembali

  // Ulangi submenu selama lanjut masih true
  while (lanjut) {
    console.log("");
    console.log(buatGaris(32, "="));
    console.log("        LIHAT MENU");
    console.log(buatGaris(32, "="));
    console.log("1. Tampilkan semua menu");
    console.log("2. Lihat detail menu (by ID)");
    console.log("0. Kembali ke menu utama");
    console.log(buatGaris(32, "-"));
    const jawab: string = await tanya("Pilih (0-2) : "); // pengguna ngetik pilihan

    // IF: pilihan kosong ditolak, soalnya Number("") hasilnya 0 dan bisa dikira pilih kembali
    if (jawab === "") {
      console.log("Pesan error: pilihan tidak boleh kosong.");
      continue; // ulang dari awal, tampilkan submenu lagi
    }

    const pilihan: number = Number(jawab); // ubah tulisan jadi angka

    // SWITCH 3: pilih aksi submenu (3 case + default, tiap case diakhiri break)
    switch (pilihan) {
      case 1: // tampilkan semua menu
        tampilSemuaMenu();
        break;
      case 2: // detail 1 menu berdasarkan ID
        await tampilDetailMenu();
        break;
      case 0: // kembali ke menu utama
        lanjut = false; // bikin perulangan submenu berhenti
        break;
      default: // angka di luar 0 sampai 2, atau bukan angka
        console.log("Pesan error: pilihan tidak valid, masukkan angka 0 sampai 2.");
        break;
    }
  }
}

// UPDATE (PROGRESS 5): UBAH MENU
// Bagian ini isinya fungsi buat nanya data baru. Kalau pengguna tekan Enter (kosong),
// nilai lama tetap dipakai, jadi kolom yang tidak mau diubah bisa dilewati.

// Fungsi buat ngecek angka bulat yang diketik pengguna.
// Hasilnya pesan error (string) kalau angkanya salah, atau "" (kosong) kalau angkanya sudah benar.
// Yang dicek: bukan huruf (NaN), bukan pecahan, tidak negatif, dan tidak di bawah minimal.
function pesanErrorAngka(jawaban: string, namaKolom: string, minimal: number): string {
  const angka: number = Number(jawaban); // ubah tulisan jadi angka
  // IF (rantai if / else if): cek satu per satu
  if (Number.isNaN(angka)) {
    return namaKolom + " harus berupa angka."; // yang diketik bukan angka, contoh "abc"
  } else if (angka % 1 !== 0) {
    return namaKolom + " harus bilangan bulat."; // ada komanya, contoh 2.5
  } else if (angka < 0) {
    return namaKolom + " tidak boleh negatif."; // angka negatif, contoh -5000
  } else if (angka < minimal) {
    return namaKolom + " minimal " + minimal + "."; // angkanya masih di bawah batas minimal
  }
  return ""; // semua pengecekan lolos, berarti tidak ada error
}

// Fungsi buat nanya teks baru (contoh nama menu). Nilai lama ikut ditampilkan.
// Kalau pengguna cuma tekan Enter, nilai lama yang dipakai.
async function bacaTeksUbah(label: string, nilaiLama: string): Promise<string> {
  const jawaban: string = await tanya(label + " [" + nilaiLama + "] (Enter = tetap) : "); // ambil ketikan pengguna
  // IF: kosong berarti pengguna tidak mau mengubah kolom ini
  if (jawaban === "") {
    return nilaiLama; // pakai nilai lama
  }
  return jawaban; // diisi, pakai yang baru
}

// Fungsi buat nanya angka bulat baru (harga atau stok). Nilai lama ikut ditampilkan.
// Enter = nilai lama tetap. Kalau diisi, angkanya dicek dulu pakai pesanErrorAngka().
// tampilLama adalah tulisan nilai lama yang ditampilkan, contoh "Rp12.000".
async function bacaAngkaUbah(label: string, nilaiLama: number, tampilLama: string, namaKolom: string, minimal: number): Promise<number> {
  // Ulangi terus sampai pengguna mengosongkan atau mengetik angka yang benar
  while (true) {
    const jawaban: string = await tanya(label + " [" + tampilLama + "] (Enter = tetap) : "); // ambil ketikan pengguna
    // IF: kosong berarti pengguna tidak mau mengubah kolom ini
    if (jawaban === "") {
      return nilaiLama; // pakai nilai lama
    }
    const pesan: string = pesanErrorAngka(jawaban, namaKolom, minimal); // cek angkanya
    // IF: pesan kosong berarti angkanya sudah benar
    if (pesan === "") {
      return Number(jawaban); // pakai angka yang baru
    }
    console.log("Pesan error: " + pesan); // angkanya salah, kasih tahu lalu ditanya lagi
  }
}

// Fungsi buat milih kategori baru (Makanan atau Minuman). Kategori lama ikut ditampilkan.
// Enter = kategori lama tetap. Dipilih pakai angka 1 atau 2.
async function bacaKategoriUbah(kategoriLama: string): Promise<string> {
  // Ulangi terus sampai pilihannya Enter, 1, atau 2
  while (true) {
    const jawaban: string = await tanya("Kategori [" + kategoriLama + "] (1 Makanan, 2 Minuman, Enter = tetap) : ");
    // IF (rantai if / else if): cocokkan jawaban dengan pilihan yang ada
    if (jawaban === "") {
      return kategoriLama; // tidak diubah
    } else if (jawaban === "1") {
      return "Makanan";
    } else if (jawaban === "2") {
      return "Minuman";
    } else {
      console.log("Pesan error: pilihan kategori hanya 1, 2, atau Enter."); // salah, ditanya lagi
    }
  }
}

// Fungsi buat nanya status tersedia baru (y/n). Nilai lama ikut ditampilkan.
// Enter = nilai lama tetap. Hasilnya true kalau y, false kalau n.
async function bacaYaTidakUbah(label: string, nilaiLama: boolean): Promise<boolean> {
  const tampilLama: string = nilaiLama ? "y" : "n"; // nilai lama ditulis y atau n
  // Ulangi terus sampai jawabannya Enter, y, atau n
  while (true) {
    const jawaban: string = (await tanya(label + " [" + tampilLama + "] (y/n, Enter = tetap) : ")).toLowerCase();
    // IF (rantai if / else if): cocokkan jawaban dengan pilihan yang ada
    if (jawaban === "") {
      return nilaiLama; // tidak diubah
    } else if (jawaban === "y") {
      return true;
    } else if (jawaban === "n") {
      return false;
    } else {
      console.log("Pesan error: jawab dengan y atau n, atau tekan Enter untuk tetap."); // salah, ditanya lagi
    }
  }
}

// Fungsi utama fitur Update: cari menu berdasarkan ID, tampilkan data lama, lalu minta data baru.
// Kolom yang dikosongkan (Enter) tidak diubah. ID tidak bisa diubah karena dipakai buat nyari menu.
// Dipanggil dari menu utama pilihan 3.
async function ubahMenu(): Promise<void> {
  console.log("");
  console.log(buatGaris(40, "="));
  console.log("UBAH MENU");
  console.log(buatGaris(40, "="));

  // IF: kalau datanya kosong, tidak ada yang bisa diubah
  if (daftarMenu.length === 0) {
    console.log("Data menu masih kosong, tambah menu dulu lewat menu 1.");
    return; // balik ke menu utama
  }

  // Tanya ID sampai tidak kosong (ketik 0 kalau batal)
  const idCari: string = await bacaTeksWajib("ID menu (0 = batal)      : ", "ID menu");
  // IF: pengguna membatalkan
  if (idCari === "0") {
    console.log("Ubah menu dibatalkan.");
    return; // balik ke menu utama
  }

  // Cari menu yang ID-nya sama, hasilnya Menu (ketemu) atau undefined (tidak ketemu)
  const menu: Menu | undefined = cariMenuById(idCari);
  // IF: ID tidak ada di daftarMenu
  if (menu === undefined) {
    console.log("Pesan error: menu dengan ID \"" + idCari.toUpperCase() + "\" tidak ditemukan.");
    return; // balik ke menu utama
  }

  // Tampilkan data lama dulu supaya pengguna tahu apa yang mau diubah
  console.log("");
  console.log("Data menu sekarang:");
  console.log("  ID        : " + menu.id);
  console.log("  Nama      : " + menu.nama);
  console.log("  Kategori  : " + menu.kategori);
  console.log("  Harga     : " + formatRupiah(menu.harga));
  console.log("  Stok      : " + menu.stok);
  console.log("  Status    : " + (menu.tersedia ? "Tersedia" : "Tidak dijual"));
  console.log("");
  console.log("Tekan Enter kalau kolom tidak mau diubah. ID tidak bisa diubah.");

  // Tanya data baru kolom demi kolom. Kolom yang dikosongkan tetap memakai nilai lama
  menu.nama = await bacaTeksUbah("Nama menu", menu.nama);
  menu.kategori = await bacaKategoriUbah(menu.kategori);
  menu.harga = await bacaAngkaUbah("Harga (rupiah)", menu.harga, formatRupiah(menu.harga), "Harga", 1); // harga minimal 1
  menu.stok = await bacaAngkaUbah("Stok", menu.stok, String(menu.stok), "Stok", 0); // stok boleh 0
  menu.tersedia = await bacaYaTidakUbah("Tersedia dijual", menu.tersedia);

  // Kabari pengguna kalau menunya sudah diubah, tampilkan data terbarunya
  console.log("");
  console.log("Menu berhasil diubah:");
  console.log("  ID        : " + menu.id);
  console.log("  Nama      : " + menu.nama);
  console.log("  Kategori  : " + menu.kategori);
  console.log("  Harga     : " + formatRupiah(menu.harga));
  console.log("  Stok      : " + menu.stok);
  console.log("  Status    : " + (menu.tersedia ? "Tersedia" : "Tidak dijual"));
}

// DELETE (PROGRESS 5): HAPUS MENU
// Bagian ini isinya fungsi buat ngehapus menu setelah pengguna konfirmasi

// Fungsi utama fitur Delete: cari menu berdasarkan ID, minta konfirmasi (y/n), lalu hapus dari array.
// Pencarian posisinya pakai findIndex, penghapusannya pakai splice.
// Dipanggil dari menu utama pilihan 4.
async function hapusMenu(): Promise<void> {
  console.log("");
  console.log(buatGaris(40, "="));
  console.log("HAPUS MENU");
  console.log(buatGaris(40, "="));

  // IF: kalau datanya kosong, tidak ada yang bisa dihapus
  if (daftarMenu.length === 0) {
    console.log("Data menu masih kosong, tidak ada yang bisa dihapus.");
    return; // balik ke menu utama
  }

  // Tanya ID sampai tidak kosong (ketik 0 kalau batal)
  const idCari: string = await bacaTeksWajib("ID menu (0 = batal)      : ", "ID menu");
  // IF: pengguna membatalkan
  if (idCari === "0") {
    console.log("Hapus menu dibatalkan.");
    return; // balik ke menu utama
  }

  // Cari posisi (index) menu di array. Hasilnya -1 kalau ID tidak ada
  const posisi: number = daftarMenu.findIndex((m: Menu) => m.id === idCari.trim().toUpperCase());
  const menu: Menu | undefined = daftarMenu[posisi]; // ambil menunya berdasarkan posisi tadi
  // IF (kondisi majemuk): ID tidak ketemu kalau posisinya -1 atau menunya tidak ada
  if (posisi === -1 || menu === undefined) {
    console.log("Pesan error: menu dengan ID \"" + idCari.toUpperCase() + "\" tidak ditemukan.");
    return; // balik ke menu utama
  }

  // Tampilkan data menu yang mau dihapus supaya pengguna yakin
  console.log("");
  console.log("Menu yang akan dihapus:");
  console.log("  ID        : " + menu.id);
  console.log("  Nama      : " + menu.nama);
  console.log("  Kategori  : " + menu.kategori);
  console.log("  Harga     : " + formatRupiah(menu.harga));
  console.log("  Stok      : " + menu.stok);

  // Minta konfirmasi dulu. Cuma jawaban y yang menghapus
  const yakin: boolean = await bacaYaTidak("Yakin mau hapus menu ini? (y/n) : ");
  // IF: pengguna yakin atau tidak
  if (yakin) {
    daftarMenu.splice(posisi, 1); // buang 1 menu di posisi tadi, array otomatis rapat lagi
    console.log("Menu " + menu.nama + " berhasil dihapus.");
    console.log("Jumlah menu sekarang: " + daftarMenu.length);
  } else {
    console.log("Hapus menu dibatalkan, data tidak berubah.");
  }
}

// SEARCH (PROGRESS 6): CARI MENU
// Bagian ini isinya fungsi buat nyari menu pakai kata kunci dan filter tambahan

// Fungsi buat ngecek 1 menu cocok atau tidak dengan kata kunci (boolean).
// Pencarian tidak sensitif huruf besar atau kecil, jadi "geprek" tetap ketemu "Ayam Geprek".
// Yang dicocokkan: nama menu dan ID menu.
function cocokKataKunci(menu: Menu, kataKunci: string): boolean {
  const kunci: string = kataKunci.trim().toLowerCase(); // kata kunci diubah ke huruf kecil semua
  // Nama dan ID juga diubah ke huruf kecil, lalu dicek mengandung kata kunci atau tidak
  return menu.nama.toLowerCase().includes(kunci) || menu.id.toLowerCase().includes(kunci);
}

// Fungsi buat nanya pilihan filter tambahan sampai valid. Hasilnya angka 1 sampai 4.
async function bacaPilihanFilter(): Promise<number> {
  // Ulangi terus sampai pengguna memilih angka yang ada
  while (true) {
    console.log("");
    console.log("Filter tambahan:");
    console.log("1. Tanpa filter");
    console.log("2. Kategori (Makanan / Minuman)");
    console.log("3. Status (Tersedia / Tidak dijual)");
    console.log("4. Rentang harga");
    const jawaban: string = await tanya("Pilih filter (1-4)       : "); // ambil ketikan pengguna
    // IF (kondisi majemuk): pilihan valid kalau 1, 2, 3, atau 4
    if (jawaban === "1" || jawaban === "2" || jawaban === "3" || jawaban === "4") {
      return Number(jawaban); // ubah tulisan jadi angka lalu kasih balik
    }
    console.log("Pesan error: pilihan filter hanya 1 sampai 4."); // salah, ditanya lagi
  }
}

// Fungsi buat nanya rentang harga (minimal dan maksimal). Hasilnya sepasang angka [minimal, maksimal].
// Harga maksimal tidak boleh lebih kecil dari harga minimal.
async function bacaRentangHarga(): Promise<[number, number]> {
  const minimal: number = await bacaAngkaBulat("Harga minimal (rupiah)  : ", "Harga minimal", 0);
  // Ulangi terus sampai harga maksimal tidak lebih kecil dari harga minimal
  while (true) {
    const maksimal: number = await bacaAngkaBulat("Harga maksimal (rupiah) : ", "Harga maksimal", 0);
    // IF: harga maksimal harus sama atau lebih besar dari harga minimal
    if (maksimal < minimal) {
      console.log("Pesan error: harga maksimal tidak boleh lebih kecil dari harga minimal.");
    } else {
      return [minimal, maksimal]; // rentangnya benar, kasih balik keduanya
    }
  }
}

// Fungsi buat nampilin hasil pencarian dalam bentuk tabel (void).
// Hasilnya berupa array Menu. Jumlah hasil selalu ditampilkan, dan kalau tidak ada yang cocok muncul pesan khusus.
function tampilHasilCari(hasil: Menu[], kataKunci: string, keteranganFilter: string): void {
  console.log(""); // baris kosong biar tampilannya tidak dempet
  console.log(buatGaris(75, "=")); // garis atas
  console.log("HASIL PENCARIAN"); // judul
  console.log("Kata kunci: \"" + kataKunci + "\" | Filter: " + keteranganFilter); // apa yang dicari
  console.log(buatGaris(75, "=")); // garis bawah judul
  // IF: cek ada hasilnya atau tidak
  if (hasil.length === 0) {
    console.log("Menu tidak ditemukan, coba kata kunci atau filter lain.");
    console.log("Jumlah hasil: 0");
    return; // tidak ada yang ditampilkan lagi
  }
  // Judul kolom, lebarnya sama dengan baris data di bawahnya
  console.log(
    "No".padEnd(3) + " | " + "ID".padEnd(6) + " | " + "Nama".padEnd(14) + " | " + "Kategori".padEnd(8) +
    " | " + "Harga".padEnd(10) + " | " + "Stok".padEnd(4) + " | Status"
  );
  console.log(buatGaris(75, "-")); // garis pemisah judul kolom dan data
  let nomor: number = 1; // nomor urut baris, mulai dari 1
  // Ambil hasil satu per satu pakai for...of
  for (const menu of hasil) {
    const keterangan: string = menu.tersedia ? "Tersedia" : "Tidak dijual";
    console.log(
      String(nomor).padEnd(3) + " | " + menu.id.padEnd(6) + " | " + menu.nama.padEnd(14) + " | " +
      menu.kategori.padEnd(8) + " | " + formatRupiah(menu.harga).padEnd(10) + " | " +
      String(menu.stok).padEnd(4) + " | " + keterangan
    );
    nomor += 1; // naik 1 buat baris berikutnya
  }
  console.log(buatGaris(75, "-")); // garis penutup tabel
  console.log("Jumlah hasil: " + hasil.length + " dari " + daftarMenu.length + " menu"); // berapa yang cocok
}

// Fungsi utama fitur Search: cari menu pakai kata kunci, lalu saring lagi pakai 1 filter tambahan.
// Pencarian memakai filter (array) dan tidak sensitif huruf besar atau kecil.
// Dipanggil dari menu utama pilihan 5.
async function cariMenu(): Promise<void> {
  console.log("");
  console.log(buatGaris(40, "="));
  console.log("CARI MENU");
  console.log(buatGaris(40, "="));

  // IF: kalau datanya kosong, tidak ada yang bisa dicari
  if (daftarMenu.length === 0) {
    console.log("Data menu masih kosong, tambah menu dulu lewat menu 1.");
    return; // balik ke menu utama
  }

  // Tanya kata kunci sampai tidak kosong (ketik 0 kalau batal)
  const kataKunci: string = await bacaTeksWajib("Kata kunci (0 = batal)  : ", "Kata kunci");
  // IF: pengguna membatalkan
  if (kataKunci === "0") {
    console.log("Cari menu dibatalkan.");
    return; // balik ke menu utama
  }

  // Langkah 1: saring menu yang nama atau ID-nya cocok dengan kata kunci
  let hasil: Menu[] = daftarMenu.filter((menu: Menu) => cocokKataKunci(menu, kataKunci));
  let keteranganFilter: string = "tanpa filter"; // dipakai buat judul hasil

  // Langkah 2: tanya filter tambahan, lalu saring lagi hasil tadi
  const pilihanFilter: number = await bacaPilihanFilter();

  // SWITCH 4: pilih filter tambahan (4 case + default, tiap case diakhiri break)
  switch (pilihanFilter) {
    case 1: // tanpa filter, hasil tetap
      break;
    case 2: { // filter kategori
      const kategori: string = await bacaKategori();
      hasil = hasil.filter((menu: Menu) => menu.kategori === kategori);
      keteranganFilter = "kategori " + kategori;
      break;
    }
    case 3: { // filter status tersedia
      const tersedia: boolean = await bacaYaTidak("Menu yang tersedia dijual? (y/n) : ");
      hasil = hasil.filter((menu: Menu) => menu.tersedia === tersedia);
      keteranganFilter = tersedia ? "status Tersedia" : "status Tidak dijual";
      break;
    }
    case 4: { // filter rentang harga
      const [minimal, maksimal] = await bacaRentangHarga();
      hasil = hasil.filter((menu: Menu) => menu.harga >= minimal && menu.harga <= maksimal);
      keteranganFilter = "harga " + formatRupiah(minimal) + " sampai " + formatRupiah(maksimal);
      break;
    }
    default: // pilihan di luar 1 sampai 4 (seharusnya tidak terjadi karena sudah dicek)
      console.log("Pesan error: pilihan filter tidak valid.");
      break;
  }

  // Tampilkan hasilnya beserta jumlah dan pesan kalau tidak ada yang cocok
  tampilHasilCari(hasil, kataKunci, keteranganFilter);
}

// BAGIAN D: FUNGSI PERHITUNGAN TRANSAKSI (DARI UTS)

// Fungsi buat nentuin diskon dari status member dan total belanja.
// Hasilnya angka desimal, contoh 0.15 artinya 15%.
function tentukanDiskon(isMember: boolean, total: number): number {
  // IF 1 (satu rantai if / else if / else dihitung 1): cari diskon yang cocok
  if (isMember && total >= batasDiskon) {
    // Member DAN belanjanya sudah mencapai batas (2 kondisi sekaligus pakai &&): diskon 15%
    return 0.15;
  } else if (total >= batasDiskon) {
    // Bukan member, tapi belanjanya sudah mencapai batas: diskon 10%
    return 0.1;
  } else if (isMember) {
    // Member, tapi belanjanya belum mencapai batas: diskon 5%
    return 0.05;
  } else {
    // Bukan member dan belanjanya belum mencapai batas: tidak ada diskon
    return 0;
  }
}

// Fungsi buat ngitung total yang harus dibayar setelah dipotong diskon
function hitungTotalBayar(total: number, diskon: number): number {
  let potongan: number = total; // awalnya sama dengan total dulu
  potongan *= diskon; // dikali diskon, jadinya nominal potongannya (operator *=)
  return Math.round(total - potongan); // total dikurang potongan, dibulatkan biar tidak ada koma aneh
}

// Fungsi buat nampilin rincian pecahan uang kembalian (void).
// Contoh kembalian 35000 jadi 1 x 20000, 1 x 10000, 1 x 5000.
function tampilRincianKembalian(kembalian: number): void {
  let sisa: number = kembalian; // sisa uang yang belum dipecah, awalnya semua kembalian
  console.log("Rincian kembalian " + formatRupiah(kembalian) + ":");
  // Cek pecahan dari yang paling besar sampai paling kecil
  for (const pecahan of daftarPecahan) {
    // Pecahan ini dipakai kalau sisa uangnya masih cukup
    if (sisa >= pecahan) {
      const banyak: number = Math.floor(sisa / pecahan); // dibagi buat tahu dapat berapa lembar/keping
      sisa = sisa % pecahan; // modulus (%) buat ambil sisa uang setelah dipecah
      console.log("  " + banyak + " x " + formatRupiah(pecahan)); // tampilkan berapa lembar
    }
  }
}

// BAGIAN F: PROSES TRANSAKSI (DARI UTS, SEKARANG ADA KERANJANG)

// Fungsi buat nyetak struk dari data transaksi (void)
function cetakStruk(t: Transaksi): void {
  // Ngitung hemat per porsi: total potongan dibagi jumlah semua porsi
  let hematPerPorsi: number = t.total - t.totalBayar; // total potongan dulu
  hematPerPorsi /= hitungTotalPorsi(t.keranjang); // lalu dibagi jumlah porsi (operator /=)
  console.log(""); // baris kosong
  console.log("========== STRUK #" + t.nomor + " =========="); // judul struk
  // Tulis isi keranjang satu per satu: nama, jumlah, harga satuan, subtotal
  for (const item of t.keranjang) {
    console.log(item.menu.nama + " x" + item.jumlah + " @" + formatRupiah(item.menu.harga) + " = " + formatRupiah(item.subtotal));
  }
  console.log(buatGaris(31, "-")); // garis pemisah isi pesanan dan rincian biaya
  console.log("Total        : " + formatRupiah(t.total)); // total sebelum diskon
  console.log("Diskon       : " + Math.round(t.diskon * 100) + "%"); // diskon dalam persen
  console.log("Hemat/porsi  : " + formatRupiah(Math.round(hematPerPorsi))); // hemat tiap porsi
  console.log("Total bayar  : " + formatRupiah(t.totalBayar)); // yang harus dibayar
  console.log("Metode bayar : " + t.metodeBayar); // dibayar pakai apa
  console.log("Kembalian    : " + formatRupiah(t.kembalian)); // uang kembalian
  console.log("Poin         : " + t.poin); // poin yang didapat
  console.log("Status       : " + t.status); // status transaksi
  console.log("==============================="); // garis penutup struk
}

// Fungsi buat bayar pakai Debit. PIN diketik pelanggan sendiri di mesin EDC,
// jadi program ini tidak tahu PIN-nya. Kasir cuma ngisi hasilnya: PIN benar atau salah.
// Hasilnya true kalau PIN benar, false kalau pelanggan memilih ganti metode bayar.
async function cekPinDebit(): Promise<boolean> {
  // Ulangi terus sampai PIN benar atau pelanggan memilih ganti metode
  while (true) {
    console.log("Pelanggan memasukkan PIN di mesin EDC.");
    const jawab: string = await tanya("PIN benar menurut mesin EDC (y/n) : ");
    // IF: PIN dianggap benar kalau kasir jawab y atau Y
    if (jawab === "y" || jawab === "Y") {
      return true; // PIN benar, bayar Debit berhasil
    }
    console.log("Pesan error: PIN salah.");
    const pilih: string = await tanya("1. Coba lagi  2. Ganti metode bayar : ");
    // IF: kalau pilih 2 berarti balik ke pilihan metode bayar
    if (pilih === "2") {
      return false; // bayar Debit tidak jadi
    }
  }
}

// Fungsi buat 1 kali transaksi dari awal sampai struk: isi keranjang, hitung total, bayar, cetak struk
async function prosesTransaksi(): Promise<void> {
  // TAHAP 1: tampilkan menu, pilih menu dan jumlah, masukkan ke keranjang
  const keranjang: ItemKeranjang[] = []; // keranjang kosong buat transaksi ini
  let lanjutPesan: boolean = true; // true berarti masih mau nambah pesanan

  // Ulangi terus selama pembeli masih mau nambah pesanan
  while (lanjutPesan) {
    tampilPilihanMenu(); // tampilkan daftar makanan dan minuman
    const idPilih: string = await tanya("ID menu (0 = batal)  : "); // pembeli ngetik id menu

    // IF 2: kalau ngetik 0 berarti transaksi dibatalkan (belum ada stok yang berubah)
    if (idPilih === "0") {
      console.log("Transaksi dibatalkan.");
      return; // keluar dari transaksi, balik ke menu utama
    }

    const jumlah: number = Number(await tanya("Jumlah pesanan       : ")); // ngetik jumlah, diubah jadi angka

    // IF 3: cek jumlah valid atau tidak (kondisinya lebih dari satu: &&, ||, !)
    // Tidak valid kalau di luar 1 sampai 20, atau bukan bilangan bulat
    if (!(jumlah >= 1 && jumlah <= maksJumlah) || jumlah % 1 !== 0) {
      console.log("Pesan error: jumlah harus bilangan bulat 1 sampai " + maksJumlah + ".");
      continue; // ulang dari awal, tampilkan menu lagi
    }

    // Cari menu yang id-nya sama dengan yang diketik pembeli
    const menu: Menu | undefined = cariMenuById(idPilih);

    // IF 4 (rantai if / else if): cek menunya ada dan masih tersedia
    if (menu === undefined) {
      // Id tidak ada di daftarMenu
      console.log("Pesan error: menu dengan ID \"" + idPilih + "\" tidak ditemukan.");
      continue; // ulang dari awal
    } else if (!menu.tersedia || menu.stok === 0) {
      // Menu tidak dijual atau stoknya habis
      console.log("Pesan error: menu " + menu.nama + " tidak tersedia.");
      continue; // ulang dari awal
    }

    // Cek apakah menu yang sama sudah ada di keranjang (pakai find)
    const itemAda: ItemKeranjang | undefined = keranjang.find((item: ItemKeranjang) => item.menu.id === menu.id);
    // Berapa porsi menu ini yang sudah ada di keranjang (0 kalau belum ada)
    const sudahDipesan: number = itemAda === undefined ? 0 : itemAda.jumlah;

    // IF 5: cek stok cukup atau tidak, hitung dari yang sudah di keranjang ditambah pesanan baru
    if (menu.stok < sudahDipesan + jumlah) {
      console.log("Pesan error: stok " + menu.nama + " tidak cukup (sisa " + menu.stok + ", di keranjang " + sudahDipesan + ").");
      continue; // ulang dari awal
    }

    // Masukkan pesanan ke keranjang
    if (itemAda !== undefined) {
      // Menu sudah ada di keranjang: jumlahnya ditambah, subtotal dihitung ulang
      itemAda.jumlah += jumlah;
      itemAda.subtotal = hitungSubtotal(menu.harga, itemAda.jumlah);
    } else {
      // Menu belum ada di keranjang: tambah baris baru pakai push
      keranjang.push({ menu: menu, jumlah: jumlah, subtotal: hitungSubtotal(menu.harga, jumlah) });
    }
    console.log("Ditambahkan ke keranjang: " + menu.nama + " x" + jumlah); // kabari pembeli
    tampilKeranjang(keranjang); // tampilkan isi keranjang sekarang

    // Tanya apakah mau nambah pesanan lagi
    const jawabTambah: string = await tanya("Tambah pesanan lagi (y/n) : ");
    lanjutPesan = jawabTambah === "y" || jawabTambah === "Y"; // y atau Y = lanjut, selain itu berhenti
  }

  // TAHAP 2: hitung total, diskon, dan poin
  const jawabMember: string = await tanya("Member (y/n)         : "); // tanya pembeli member atau bukan
  // Dianggap member kalau jawabnya y atau Y
  const isMember: boolean = jawabMember === "y" || jawabMember === "Y";

  const total: number = hitungTotalKeranjang(keranjang); // total belanja semua isi keranjang
  const diskon: number = tentukanDiskon(isMember, total); // diskonnya 0%, 5%, 10%, atau 15%
  const totalBayar: number = hitungTotalBayar(total, diskon); // total setelah dipotong diskon

  // Poin dari transaksi ini (pakai let karena bisa bertambah)
  let poin: number = 0;
  // IF 6: poin cuma buat member
  if (isMember) {
    poin += poinTambahan; // member dapat tambahan poin (operator +=)
  }

  // Tampilkan ringkasan sebelum bayar
  console.log("");
  console.log("Total belanja      : " + formatRupiah(total));
  console.log("Diskon             : " + Math.round(diskon * 100) + "%");
  console.log("Total bayar        : " + formatRupiah(totalBayar));

  // TAHAP 3: pembayaran, diulang terus sampai lunas atau transaksi dibatalkan
  let metodeBayar: string = ""; // nama metode bayar yang akhirnya dipakai
  let kembalian: number = 0; // uang kembalian
  let lunas: boolean = false; // true kalau pembayaran sudah berhasil
  let dibatalkan: boolean = false; // true kalau pembeli memilih batal

  // Ulangi pilih metode bayar selama belum lunas dan belum dibatalkan
  while (!lunas && !dibatalkan) {
    console.log("");
    console.log("Metode bayar: 1. Tunai  2. QRIS  3. Debit  0. Batal transaksi");
    const pilihanBayar: number = Number(await tanya("Pilih metode bayar   : ")); // pilihan diubah jadi angka

    // SWITCH 1: pilih cara bayar (4 case + default, tiap case diakhiri break)
    switch (pilihanBayar) {
      case 1: // bayar Tunai
        metodeBayar = "Tunai";
        {
          const uang: number = Number(await tanya("Uang dibayar        : ")); // uang dari pembeli
          // NESTED (if di dalam if di dalam switch): switch (tingkat 1) -> if (tingkat 2) -> if (tingkat 3)
          if (uang >= totalBayar) {
            kembalian = uang - totalBayar; // uang cukup, hitung kembaliannya
            lunas = true; // pembayaran berhasil
            if (kembalian > 0) {
              // Ada kembalian: tampilkan rincian pecahannya
              tampilRincianKembalian(kembalian);
            }
          } else {
            // Uang kurang: pembeli diminta pilih metode bayar lagi
            console.log("Pesan: uang kurang, silakan pilih metode bayar lagi.");
          }
        }
        break; // selesai case 1, keluar dari switch

      case 2: // bayar QRIS
        metodeBayar = "QRIS";
        lunas = true; // QRIS langsung dianggap berhasil
        break; // selesai case 2, keluar dari switch

      case 3: // bayar Debit
        metodeBayar = "Debit";
        {
          // Tanya hasil PIN dari mesin EDC (diulang di dalam fungsi sampai benar atau ganti metode)
          const pinBenar: boolean = await cekPinDebit();
          // IF: Debit berhasil cuma kalau PIN benar
          if (pinBenar) {
            lunas = true; // pembayaran berhasil
          } else {
            console.log("Kembali ke pilihan metode bayar.");
          }
        }
        break; // selesai case 3, keluar dari switch

      case 0: // batal transaksi
        dibatalkan = true; // bikin perulangan pembayaran berhenti
        break; // selesai case 0, keluar dari switch

      default: // pilihan metode bayar tidak ada
        console.log("Pesan error: metode bayar tidak tersedia.");
        break; // keluar dari switch
    }
  }

  // IF: kalau dibatalkan, stok, pendapatan, dan poin tidak berubah
  if (dibatalkan) {
    console.log("Transaksi dibatalkan.");
    return; // balik ke menu utama
  }

  // TAHAP 4: pembayaran berhasil, update data lalu cetak struk
  // Kurangi stok tiap menu yang ada di keranjang
  for (const item of keranjang) {
    item.menu.stok -= item.jumlah; // stok berkurang sebanyak yang dibeli (operator -=)
  }
  totalPendapatan += totalBayar; // tambahkan ke total pendapatan
  totalPoin += poin; // tambahkan ke total poin

  // Naikkan nomor transaksi lalu siapkan data buat struk
  jumlahTransaksi = jumlahTransaksi + 1; // operator + (penjumlahan), nomor transaksi naik 1
  const transaksi: Transaksi = {
    nomor: jumlahTransaksi, // nomor struk
    keranjang: keranjang, // isi belanjaan
    total: total, // total sebelum diskon
    diskon: diskon, // diskon yang didapat
    totalBayar: totalBayar, // total yang dibayar
    metodeBayar: metodeBayar, // cara bayar
    kembalian: kembalian, // uang kembalian
    poin: poin, // poin yang didapat
    status: "LUNAS", // struk cuma dicetak kalau sudah bayar, jadi pasti LUNAS
  };
  cetakStruk(transaksi); // cetak struknya
}

// BAGIAN G: MENU UTAMA (MUTER TERUS SAMPAI PENGGUNA PILIH KELUAR)

// Fungsi buat nampilin pilihan menu utama (void)
function tampilMenuUtama(): void {
  console.log("");
  console.log(buatGaris(32, "=")); // garis atas
  console.log("        KASIR KANTIN"); // judul program
  console.log(buatGaris(32, "=")); // garis bawah judul
  console.log("1. Tambah menu (Create)");
  console.log("2. Lihat menu (Read)");
  console.log("3. Ubah menu (Update)");
  console.log("4. Hapus menu (Delete)");
  console.log("5. Cari menu (Search)");
  console.log("6. Transaksi pembelian");
  console.log("0. Keluar");
  console.log(buatGaris(32, "-")); // garis penutup
}

// Fungsi buat nampilin ringkasan saat pengguna keluar dari program (void)
function tampilRingkasanAkhir(): void {
  console.log("");
  console.log("Jumlah transaksi : " + jumlahTransaksi); // berapa transaksi yang selesai
  console.log("Total pendapatan : " + formatRupiah(totalPendapatan)); // total uang masuk
  console.log("Total poin member: " + totalPoin); // total poin member
  console.log("Sisa stok akhir  :");
  // Tampilkan sisa stok tiap menu pakai forEach
  daftarMenu.forEach((menu: Menu) => {
    console.log("  " + menu.id + " " + menu.nama + ": " + menu.stok);
  });
  console.log("Terima kasih, program selesai.");
}

// Fungsi utama: nampilin menu utama terus-terusan sampai pengguna pilih 0 (keluar)
async function jalankanAplikasi(): Promise<void> {
  let berjalan: boolean = true; // true = program masih jalan, false = mau keluar

  // Ulangi menu selama berjalan masih true
  while (berjalan) {
    tampilMenuUtama(); // tampilkan pilihan menu
    const jawab: string = await tanya("Pilih menu (0-6) : "); // pengguna ngetik pilihan

    // IF 8: pilihan kosong ditolak, soalnya Number("") hasilnya 0 dan bisa dikira pilih keluar
    if (jawab === "") {
      console.log("Pesan error: pilihan tidak boleh kosong.");
      continue; // ulang dari awal, tampilkan menu lagi
    }

    // Ubah jawaban (tulisan) jadi angka. Kalau yang diketik huruf hasilnya NaN dan masuk default
    const pilihan: number = Number(jawab);

    // SWITCH 2: pilih menu utama (6 case + 1 keluar + default)
    switch (pilihan) {
      case 1: // Create (tambah menu)
        await tambahMenu();
        break;
      case 2: // Read (lihat menu)
        await lihatMenu();
        break;
      case 3: // Update (ubah menu)
        await ubahMenu();
        break;
      case 4: // Delete (hapus menu)
        await hapusMenu();
        break;
      case 5: // Search (cari menu)
        await cariMenu();
        break;
      case 6: // transaksi pembelian (kode dari UTS)
        await prosesTransaksi();
        break;
      case 0: // keluar dari program
        berjalan = false; // bikin perulangan while berhenti
        break;
      default: // angka di luar 0 sampai 6, atau bukan angka
        console.log("Pesan error: pilihan menu tidak valid, masukkan angka 0 sampai 6.");
        break;
    }
  }

  // Perulangan sudah berhenti: tampilkan ringkasan lalu tutup readline
  tampilRingkasanAkhir();
  rl.close();
}

// Jalankan programnya. Kalau ada error yang tidak terduga, tampilkan pesannya lalu tutup readline
jalankanAplikasi().catch((kesalahan: unknown) => {
  console.log("Terjadi kesalahan: " + String(kesalahan));
  rl.close();

});
