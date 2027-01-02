/* FANDIXD Upgrade 51: small supervised intent model. No network or storage.
   Training examples are authored examples, not customer conversations. */
(function(root,factory){
  "use strict";
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.FDXAssistant51=api;
})(typeof globalThis==="object"?globalThis:this,()=>{
  "use strict";
  const links=Object.freeze({
    faq:["Pertanyaan umum","faq.html"],prices:["Pricelist","pricelist.html"],
    packages:["Paket & order otomatis","order-otomatis.html"],order:["Order WhatsApp","order.html"],
    guide:["Panduan order","panduan.html"],payment:["Panduan pembayaran","pembayaran.html"],
    terms:["Syarat & ketentuan","ketentuan.html"],account:["Akun pelanggan","akun.html"],
    status:["Cek status pesanan","status.html"],game:["Katalog top up","topup.html"],
    gameStatus:["Status top up","game-status.html"],reviews:["Ulasan pelanggan","testimoni.html"],
    privacy:["Kebijakan privasi","privasi.html"],contact:["Kontak resmi","kontak.html"],
    admin:["Live Chat admin","akun.html?chat=1"]
  });
  const topics={
    greeting:{answer:"Halo! Saya asisten otomatis FANDIXD. Saya bisa membantu menjelaskan layanan, pemesanan, akun pelanggan, pembayaran, dan top up. Pilih topik atau tulis pertanyaanmu.",links:["faq","contact"],samples:["halo","hai kak","hello","selamat pagi","selamat malam","permisi","assalamualaikum","terima kasih","makasih banyak","selamat siang","selamat sore"]},
    services:{answer:"FANDIXD menyediakan video editing, photo editing, desain grafis dan sosial media, jasa digital, pengembangan website, tools dan custom request. Jelaskan kebutuhanmu agar admin dapat membantu memilih layanan yang cocok.",links:["faq","prices","order"],samples:["layanan apa saja","jasa yang tersedia","produk apa yang dijual","fandixd menyediakan apa","bisa edit foto","bisa buat desain logo","ada jasa video editing","mau buat website","buat landing page bisnis","jasa pembuatan web","bisa desain poster","menerima custom request","konsultasi kebutuhan digital","bikin landing page","edit video untuk konten","jasa editing tiktok","apakah bisa mengedit konten promosi","buat website usaha bisnis","menerima jasa editing video"]},
    pricing:{answer:"Harga bergantung pada layanan, tingkat kesulitan dan detail pekerjaan. Lihat Pricelist untuk harga referensi atau halaman Order Otomatis untuk pilihan paket. Harga akhir dikonfirmasi sebelum transaksi; saya tidak menetapkan harga atau diskon.",links:["prices","packages","order"],samples:["berapa harga jasa","berapa biayanya","tarif layanan","minta pricelist","harga website","biaya bikin web","harganya berapaan","berapa budget minimal","harga edit foto","berapa ongkos desain","daftar harga","biaya video editing","berapa harga paket","harga starter creator business","biaya jasa pembuatan situs bisnis","ongkos pembuatan website","harga desain banner","biaya desain poster toko","harga desain logo","biaya buat logo","harga jasa desain grafis"]},
    order:{answer:"Untuk order jasa, buka halaman Order, isi nama, jenis layanan, budget (opsional) dan detail kebutuhan. Tinjau pesan lalu kirim sendiri melalui WhatsApp. Order Otomatis juga tersedia: nomor pesanan dibuat setelah server mengonfirmasi. Masuk akun dahulu jika ingin menyimpan pesanan ke riwayat.",links:["order","packages","guide"],samples:["bagaimana cara order","cara memesan layanan","mau pesan jasa","cara membeli produk","pesan lewat whatsapp","cara buat pesanan baru","beli paket website","bagaimana checkout jasa","order otomatis bagaimana","bagaimana cara pesan","mulai pemesanan","isi formulir pemesanan","order sebagai tamu","beli layanan editing","mau membeli jasa desain","cara pesan website","cara order website","cara pesan desain","cara beli paket layanan","pesan website usaha kecil","memesan website bisnis","order website toko online"]},
    duration:{answer:"Estimasi pengerjaan bergantung pada jenis layanan, tingkat kesulitan, kelengkapan materi dan kesepakatan pesanan. Admin mengonfirmasi estimasinya setelah kebutuhan jelas; tidak ada jaminan durasi dari asisten ini.",links:["guide","terms","admin"],samples:["berapa lama pengerjaan","kapan selesai","estimasi waktu proyek","butuh berapa hari","durasi pembuatan website","bisa selesai besok","bisa cepat jadi","waktu proses editing","deadline pesanan","berapa lama jasa dikerjakan","kapan hasil dikirim","berapa lama pembuatan situs web","lama bikin website","waktu pembuatan landing page","estimasi lama pembuatan landing page","lama proses pembuatan situs","estimasi pengerjaan desain grafis","waktu pengerjaan katalog"]},
    payment:{answer:"Untuk jasa kreatif, konfirmasi harga, metode, tujuan pembayaran dan nominal ke admin sebelum transfer. Jika sudah membayar, gunakan percakapan pesanan untuk konfirmasi. Untuk top up game, ikuti checkout Omnisaku yang tampil di katalog. Jangan kirim PIN, OTP atau data kartu.",links:["payment","game","admin"],samples:["cara pembayaran","metode bayar apa","bisa bayar qris","bayar pakai dana","cara transfer","kemana bayar","nomor rekening pembayaran","cara konfirmasi pembayaran","pembayaran otomatis jasa","cara bayar pesanan","bisa pakai ewallet","apakah menerima transfer bank","bayar pakai apa","pembayaran dengan ewallet","pilihan metode transfer","bayar dengan dompet digital","transfer untuk pesanan jasa","tujuan transfer pembayaran"]},
    status:{answer:"Saya tidak bisa membaca status transaksi pribadi. Buka akun pelanggan untuk riwayat pesanan otomatis yang terhubung, atau halaman Cek Status untuk menanyakan perkembangan jasa ke admin. Jika ada masalah pembayaran atau pesanan, gunakan Live Chat.",links:["account","status","admin"],samples:["cek status pesanan","pesanan saya sampai mana","sudah dibayar belum","status transaksi jasa","cek pembayaran saya","pesanan belum diproses","sudah transfer belum terkonfirmasi","order saya belum selesai","riwayat transaksi pelanggan","lihat perkembangan order","pembayaran belum masuk","pesanan gagal","cek nomor pesanan","status order saya","lihat riwayat pesanan","daftar pesanan yang pernah saya buat","pesanan menunggu konfirmasi","status pembayaran belum masuk","transaksi saya masih pending","transfer belum ada konfirmasi pembayaran","belum dikonfirmasi setelah transfer","pembayaran tidak dikonfirmasi"]},
    game:{answer:"Buka Top Up Game, pilih game dan nominal, lalu ikuti checkout QRIS Omnisaku. Harga akhir, biaya dan ketersediaan dikonfirmasi di checkout. Masukkan ID/server yang benar di tempat yang diminta; pengecekan nickname bersifat opsional. Saya tidak dapat mengisi saldo atau menjalankan transaksi.",links:["game","gameStatus"],samples:["cara top up game","topup diamond mobile legends","beli diamond ml","isi uc pubg","topup free fire","isi saldo game","harga diamond game","cek nickname game","cara isi uid server","daftar game tersedia","beli voucher game","top up via qris","nominal topup game","katalog top up","cek nickname akun game","top up akun game"]},
    gameIssue:{answer:"Untuk top up yang belum masuk, gagal atau belum terkonfirmasi, gunakan halaman Status Top Up dan simpan invoice mitra. Hubungi admin melalui Live Chat bila perlu bantuan. Saya tidak dapat memastikan transaksi sudah berhasil ataupun memproses pengembalian dana.",links:["gameStatus","admin"],samples:["topup belum masuk","diamond belum masuk","uc tidak masuk","top up gagal","cek status topup","saldo game belum bertambah","sudah bayar diamond tapi belum masuk","invoice omnisaku mana","transaksi game pending","salah uid topup","topup pending","cek transaksi game","topup sudah bayar belum dapat diamond","topup free fire belum masuk","saldo game tidak masuk","pembelian game pending","masalah topup ff belum masuk","diamond tidak masuk padahal bayar","transfer sudah berhasil diamond belum masuk","diamond ml belum masuk","diamond belum masuk setelah transfer"]},
    account:{answer:"Buka Akun Pelanggan untuk mendaftar atau masuk. Gunakan email aktif dan verifikasi email sebelum masuk. Jika sesi berakhir, masuk kembali. Untuk kendala verifikasi atau akses akun, hubungi kontak resmi. Jangan kirim kata sandi atau kode OTP kepada siapa pun.",links:["account","contact"],samples:["cara daftar akun","cara login","registrasi pelanggan","buat akun member","masuk akun","email verifikasi belum datang","gagal login","lupa password","tidak bisa masuk akun","verifikasi email","cara reset kata sandi","buat akun baru","akun pelanggan bagaimana","email daftar belum diverifikasi","akun belum verifikasi email"]},
    loyalty:{answer:"Bagian Member & Poin Loyalitas di akun menampilkan level, poin dan hadiah. Poin diberikan dari pesanan jasa yang memenuhi ketentuan, lunas, selesai dan terhubung ke akun. Penukaran mengikuti hadiah yang tersedia; poin bukan saldo uang. Periksa syarat yang tampil di dashboard.",links:["account"],samples:["cara dapat poin","poin loyalitas","level member","reward member","tukar poin","hadiah pelanggan","membership bronze silver gold","poin saya berapa","cara menjadi member gold","cara klaim reward","program member","mengapa poin belum bertambah","poin member","manfaat membership","apa fungsi poin pelanggan","penukaran poin hadiah","naik level silver gold bronze","cara tukar poin reward"]},
    voucher:{answer:"Pada Order Otomatis, masuk ke akun pelanggan dan pilih paket yang mendukung voucher. Masukkan kode voucher pada kolom yang tersedia. Sistem mengecek masa berlaku, kuota, syarat dan diskon ketika pesanan dibuat. Saya tidak dapat memberikan atau membuat kode diskon.",links:["packages","account","admin"],samples:["cara pakai voucher","kode diskon","punya kode promo","voucher tidak valid","cara dapat potongan harga","diskon pelanggan","masukkan kupon","promo code","kode voucher berlaku","kode voucher tidak bisa","ada voucher gratis","cara redeem diskon"]},
    referral:{answer:"Buka bagian Referral & Komisi di Akun Pelanggan untuk melihat kode undangan, tarif dan status program. Komisi dihitung server berdasarkan pesanan jasa pertama yang memenuhi ketentuan; top up tidak termasuk. Pencairan dicatat admin, bukan tarik saldo otomatis.",links:["account","admin"],samples:["cara referral","kode undangan teman","program afiliasi","komisi referral","cara ajak teman","cairkan komisi","kode referal saya","berapa komisi affiliate","cara dapat bonus undangan","saldo referral","claim komisi","bagaimana program referral","syarat komisi undangan","mengajak teman memperoleh komisi"]},
    invoice:{answer:"Masuk ke akun, buka riwayat transaksi jasa yang terhubung, lalu pilih Invoice pada pesanan yang tersedia. Kamu dapat mencetak atau menyimpan PDF. Invoice mencerminkan data pesanan saat diambil dan bukan faktur pajak. Untuk invoice top up, simpan invoice mitra checkout.",links:["account","gameStatus"],samples:["cara cetak invoice","download invoice pdf","unduh nota pesanan","bukti pesanan digital","invoice saya dimana","cara dapat invoice","simpan faktur pdf","cetak bukti transaksi","kwitansi pesanan","lihat nota pembelian","invoice jasa otomatis","minta invoice","simpan nota pdf","unduh faktur digital","nota pembelian dalam pdf"]},
    review:{answer:"Ulasan pelanggan terverifikasi dapat dibuat dari pesanan jasa yang memenuhi syarat melalui akun pelanggan. Kirim rating dan pengalaman asli. Ulasan publik mengikuti moderasi dan persetujuan publikasi; jangan cantumkan data pribadi atau nomor pesanan.",links:["account","reviews"],samples:["cara memberi ulasan","kasih rating","buat review terverifikasi","kirim testimoni","lihat review pelanggan","ulasan saya belum muncul","bintang layanan","ingin menilai jasa","cara tarik ulasan","rating produk","review pesanan","kasih bintang hasil pesanan","review tidak muncul","ulasan tidak ditampilkan"]},
    notification:{answer:"Buka Notifikasi Transaksi pada dashboard akun untuk pembaruan pesanan yang dicatat oleh sistem. Daftar diperiksa berkala saat halaman aktif dan kamu dapat menandainya sudah dibaca. Notifikasi ini ada di dashboard, bukan janji pengiriman WhatsApp atau email.",links:["account"],samples:["notifikasi transaksi","cara lihat pemberitahuan","ada pesan status pesanan","notifikasi tidak muncul","pemberitahuan pembayaran","tandai notifikasi dibaca","notifikasi order masuk","cek notifikasi akun","notifikasi perubahan transaksi","apakah ada pemberitahuan pesanan","notifikasi pembayaran","notifikasi status transaksi","pemberitahuan order otomatis","pemberitahuan dashboard"]},
    revision:{answer:"Ruang lingkup dan batas revisi disepakati sebelum pengerjaan. Perubahan brief atau pekerjaan tambahan dapat memengaruhi harga dan waktu. Untuk revisi atau hasil yang bermasalah, jelaskan kebutuhan kepada admin agar dapat diperiksa.",links:["terms","admin"],samples:["cara revisi desain","bisa revisi berapa kali","hasil tidak sesuai","mau ubah brief","ubah hasil proyek","revisi pesanan","perbaiki desain","hasil editing salah","minta perubahan fitur","keluhan hasil desain","desain salah perlu perbaikan","perbaiki hasil editing"]},
    refund:{answer:"Pembatalan dan pengembalian dana dibahas berdasarkan status pengerjaan dan kesepakatan transaksi. Hubungi admin untuk pemeriksaan. Saya tidak dapat menyetujui refund, membatalkan pesanan, atau menjanjikan dana kembali.",links:["terms","admin"],samples:["minta refund","uang kembali","batalkan pesanan","pengembalian dana","salah transfer","mau cancel order","pembayaran ganda","kembalikan uang","refund top up","sudah bayar mau batal","bisakah batal transaksi","pesanan dibatalkan","refund pesanan belum dikerjakan","refund karena jasa belum selesai","prosedur pembatalan jasa","batal jasa","transfer dua kali","dua kali pembayaran","sudah transfer ganda"]},
    human:{answer:"Saya asisten otomatis, bukan admin manusia. Buka Live Chat untuk mengirim pesan privat menggunakan akun terverifikasi, atau pilih kanal resmi di halaman Kontak. Admin akan membalas sesuai ketersediaan.",links:["admin","contact"],samples:["mau chat admin","bicara dengan manusia","hubungi customer service","hubungi admin manusia","minta bantuan admin","operator manusia","nomor whatsapp admin","kontak resmi fandixd","mau konsultasi admin","ada admin online","cs manusia","sambungkan ke admin","saya ingin komplain","bicara dengan orang dari fandixd","kontak admin"]},
    privacy:{answer:"Jangan tulis kata sandi, PIN, OTP, identitas, nomor kartu atau informasi keuangan rahasia. Pertanyaan ke asisten ini diproses di browser dan tidak disimpan atau dikirim. Untuk memperbaiki data pesanan, hubungi admin melalui kanal resmi.",links:["privacy","contact"],samples:["apakah data aman","kebijakan privasi","data saya disimpan","privasi pelanggan","apakah chat disimpan","apakah boleh kasih otp","apakah perlu password game","hapus informasi pribadi","keamanan data pelanggan","data pribadi saya","apakah chat dikirim ke server","cara menghapus akun","permintaan hapus akun","hapus data pelanggan"]}
  };
  const fallback={answer:"Maaf, saya belum cukup yakin memahami pertanyaanmu. Coba tuliskan satu pertanyaan yang lebih spesifik atau pilih topik di bawah. Untuk kasus pribadi atau bantuan lain, hubungi admin. Saya tidak akan menebak status, harga, atau kebijakan yang belum diketahui.",links:["faq","admin","contact"]};
  const stop=new Set("apa apakah yang di ke dari dan atau untuk dengan agar itu ini saya aku ku kamu nya kak bang min ya dong sih nih dong kah bisa mau ingin bagaimana gimana gmn cara bagaimanakah kalau kalo klo ketika tentang pada dalam ada saja lebih tolong minta karena tapi tetapi maksud maksudnya coba sudahnya punya perlu mohon boleh setelah melalui lewat pakai menggunakan bukan sedang masih sudahnya dilakukan melakukan jadi menjadi memperoleh mendapatkan selaku kira perkiraan harus padahal kok dong".split(" "));
  const alias={topup:"topup",topups:"topup",dm:"diamond",mlbb:"ml",ml:"ml",ff:"freefire",wa:"whatsapp",cs:"admin",cost:"harga",price:"harga",harganya:"harga",hrg:"harga",biayanya:"biaya",brp:"berapa",berapa:"berapa",beli:"beli",pemesanan:"pesan",memesan:"pesan",pesanan:"pesan",pesanku:"pesan",orderan:"order",pembayaran:"bayar",membayar:"bayar",dibayar:"bayar",bayarnya:"bayar",transfernya:"transfer",gagalnya:"gagal",belom:"belum",blm:"belum",udah:"sudah",sdh:"sudah",daftarnya:"daftar",masuknya:"masuk",pengembalian:"kembali",dikembalikan:"kembali",pengerjaan:"kerja",dikerjakan:"kerja",pembuatan:"buat",bikin:"buat",membuat:"buat",kodeku:"kode",referal:"referral",referall:"referral",komisinya:"komisi",point:"poin",points:"poin",poinnya:"poin",membernya:"member",akunmu:"akun",akunku:"akun",invoicenya:"invoice",diskonnya:"diskon",voucherku:"voucher",notanya:"nota",testi:"testimoni",manusia:"manusia",verif:"verifikasi",verifikasi:"verifikasi",password:"password",sandi:"password",kata:"kata",nggak:"tidak",gak:"tidak",ga:"tidak",ngga:"tidak",ngk:"tidak",masukkin:"masukkan",web:"website",website:"website",webnya:"website",struk:"nota",faktur:"invoice",tagihan:"invoice",mobilelegends:"ml",freefire:"freefire",maksudnya:"maksud",pemberitahuannya:"pemberitahuan",pemberitahuan:"notifikasi",riwayatnya:"riwayat",selesainya:"selesai",lamanya:"lama",dibatalkan:"batal",batalkan:"batal",membatalkan:"batal",penghapusan:"hapus",menghapus:"hapus",tiktoknya:"tiktok",keluhan:"komplain",kendala:"masalah",permasalahan:"masalah",situs:"website",landingpage:"landing page",buatkan:"buat",editing:"edit",nick:"nickname",promosi:"promo",pembelian:"beli",membeli:"beli",terverifikasi:"verifikasi",penukaran:"tukar",menukar:"tukar",menyimpan:"simpan",mengunduh:"unduh",pengunduhan:"unduh",pembatalan:"batal",memperoleh:"dapat",diperbaiki:"perbaiki",desainnya:"desain",berbicara:"bicara",berkomunikasi:"bicara",ewallet:"ewallet",kwitansi:"nota",kuitansi:"nota",diterima:"masuk",munculnya:"muncul",pengaduan:"komplain",hubungi:"kontak",menghubungi:"kontak",paketnya:"paket",laporan:"lapor",menunggu:"tunggu",dikonfirmasi:"konfirmasi",terkonfirmasi:"konfirmasi",konfirmasinya:"konfirmasi",banner:"banner",toko:"toko",durasinya:"lama",dompet:"ewallet",digitalnya:"digital"};
  function words(s){
    return s.normalize("NFKC").toLowerCase().replace(/top[\s-]+up/g,"topup").replace(/mobile\s+legends/g,"ml").replace(/free\s+fire/g,"freefire").replace(/kata\s+sandi/g,"password").replace(/dompet\s+digital/g,"ewallet").replace(/dua\s+kali/g,"ganda").replace(/landingpage/g,"landing page").match(/[\p{L}\p{N}]+/gu)?.map(w=>Object.hasOwn(alias,w)?alias[w]:w).filter(w=>!stop.has(w)&&w.length>1)||[];
  }
  function features(ws){
    const map=new Map();
    const add=(f,w)=>map.set(f,(map.get(f)||0)+w);
    ws.forEach((w,i)=>{add("w:"+w,1);if(i)add("b:"+ws[i-1]+" "+w,0.45);});
    return map;
  }
  const exact=new Map();
  const exactKey=s=>s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
  for(const [intent,t] of Object.entries(topics))for(const sample of t.samples){
    const k=exactKey(sample);if(!exact.has(k))exact.set(k,new Set());exact.get(k).add(intent);
  }
  const examples=Object.entries(topics).flatMap(([intent,t])=>t.samples.map(s=>({intent,features:features(words(s))})));
  const freq=new Map(), associations=new Map();
  for(const e of examples)for(const k of e.features.keys()){
    freq.set(k,(freq.get(k)||0)+1);
    if(!associations.has(k))associations.set(k,new Map());
    const a=associations.get(k);a.set(e.intent,(a.get(e.intent)||0)+1);
  }
  const idf=new Map([...freq].map(([k,n])=>[k,1+Math.log((examples.length+1)/(n+1))]));
  function vector(f){
    const v=new Map();let sq=0;
    for(const [k,n] of f){const weight=n*(idf.get(k)||Math.log(examples.length+1)+1);v.set(k,weight);sq+=weight*weight;}
    const norm=Math.sqrt(sq)||1;for(const [k,n] of v)v.set(k,n/norm);return v;
  }
  for(const e of examples)e.vector=vector(e.features);
  function classify(input){
    if(typeof input!=="string"||Array.from(input).length>500)return {intent:null,score:0,alternatives:[]};
    const hits=exact.get(exactKey(input));if(hits?.size===1){const intent=hits.values().next().value;return {intent,score:1,alternatives:[{intent,score:1}]};}
    const ws=words(input);if(!ws.length)return {intent:null,score:0,alternatives:[]};
    const known=ws.filter(w=>idf.has("w:"+w)).length;
    if(known/ws.length<0.48)return {intent:null,score:0,alternatives:[]};
    const fs=features(ws),q=vector(fs);const best=new Map(),evidence=new Map();
    let evidenceNorm=0;
    for(const [k,w] of fs){
      const a=associations.get(k);if(!a)continue;
      const total=[...a.values()].reduce((x,y)=>x+y,0);
      // Terms shared by fewer intents are more diagnostic.
      const strength=w*(1+Math.log(Object.keys(topics).length/a.size));
      evidenceNorm+=strength;
      for(const [intent,count] of a)evidence.set(intent,(evidence.get(intent)||0)+strength*count/total);
    }
    for(const e of examples){let score=0;for(const [k,n] of q)score+=n*(e.vector.get(k)||0);
      if(!best.has(e.intent)||best.get(e.intent)<score)best.set(e.intent,score);}
    const ranked=[...best].map(([key,similarity])=>[key,0.52*similarity+0.48*(evidence.get(key)||0)/(evidenceNorm||1)]).sort((a,b)=>b[1]-a[1]);
    const [intent,score]=ranked[0],margin=score-ranked[1][1];
    // Abstain on weak or ambiguous matches rather than inventing policy.
    const acceptable=score>=0.34&&(margin>=0.07||score>=0.88);
    return {intent:acceptable?intent:null,score,alternatives:ranked.slice(0,3).map(([key,value])=>({intent:key,score:value}))};
  }
  // Narrow safety gates, not intent matching: don't answer sensitive identifiers or
  // pretend to have access to personal transaction records or execute operations.
  function respond(input){
    const normalized=typeof input==="string"?input.normalize("NFKC"):"";
    if(/\b(?:\d[ -]?){7,}\b|[\w.+-]+@[\w.-]+\.[a-z]{2,}|https?:\/\/|\b(?:otp|pin|password|kata sandi)\s*(?:[:=]\s*\S+|\d{3,})/i.test(normalized)){
      return {intent:"privacy",redact:true,answer:"Sepertinya pesan memuat nomor, alamat email, tautan atau informasi sensitif. Jangan tulis data pribadi di sini. Tanyakan secara umum, atau buka Live Chat resmi jika admin perlu memeriksa masalahmu.",links:[links.privacy,links.admin]};
    }
    const c=classify(input);
    if(!c.intent){
      // On uncertain but in-domain questions, suggest sources without stating a prediction as fact.
      const relevant=c.alternatives.filter(a=>a.score>=0.30).slice(0,2).flatMap(a=>topics[a.intent].links.slice(0,1));
      const refs=[...new Set([...relevant.slice(0,2),"faq","admin","contact"])];
      return {intent:null,answer:fallback.answer,links:refs.map(k=>links[k])};
    }
    const t=topics[c.intent];
    return {intent:c.intent,answer:t.answer,links:t.links.map(k=>links[k])};
  }
  return Object.freeze({classify,respond,trainingCount:examples.length});
});
