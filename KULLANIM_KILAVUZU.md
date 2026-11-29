# SEFA Motion Studio — V1.0 öncesi RC1 kullanıcı kılavuzu
**Yayımlanmış V1.0 değildir.** Yerel, genel amaçlı geliştirici/teknik kabul adayı.
## Kurulum
Node.js 22, Git, Chrome/Chromium ve MP4 için FFmpeg/FFprobe (PATH üzerinde). Blender çevrimdışı üretim için 4.5.16 LTS. Depoyu klonlayın, kökte npm ci çalıştırın. npm test ile regresyonları çalıştırın. node scripts/editor-server.mjs; tarayıcıda http://127.0.0.1:4173. Sunucu yalnız loopback, güvenilir yerel projeler için; internete açmayın. Npm metadata bağımlılık kilidi nedeniyle 0.11.1 kalır.
## İş akışı
Hazır proje seçin veya JSON yükleyin; sahne, katman, klip, metin, konum, ölçek, dönüş, opacity ve anahtar kareleri düzenleyin. Varlık kütüphanesi orijinal örnek modelleri içerir. JSON kaydet ile kaynak projeyi saklayın. Geri al/yinele 30 adım. Ses track ve WAV export var, canlı oynatma sessiz.
Komutlar: oluştur; şablon=ürün; süre=6; biçim=dikey; motor=three. İngilizce create; template=logo; seconds=4. JSON version 1 create/edit, doğrula ve uygula; serbest doğal dil/LLM değil. CLI: node scripts/command-build.mjs command.txt project.json [existing.json].
## Dışa aktarım
Editörden çözünürlük/FPS/kalite seçip Render işi JSON indirin. node scripts/export-queue.mjs job.json out/my-export. Her iş için boş/yeni hedef klasör kullanın; eski çıktının üzerine yazılmaz. CLI JSON listesi [{id,job}] ile seri kuyruk. Çıktı final.mp4, raw.mp4, audio.wav ve queue.json; still işinde frame.png. CRF veya hedef bitrate, 720p/1080p/4k ayarları; 4K hareketli video henüz kabul edilmiş değil. FPS kaynak kare örnekleme; ara kare üretmez. Tam süre uyumu gerekir.
Legacy JSON/scalar PBR; Three.js GLB ve dosya PBR/HDRI; Blender JSON/scalar PBR, önceden hesaplanmış PNG. Blender için export planı ve motor seçimi sonrası çözülmüş proje ile node scripts/blender-render.mjs resolved.json 0,1,...; en fazla 120 timeline kare/çağrı. sourceHold açıkça sabit kaynak kare seçer; hareketli Cycles yerine geçmez. Her çağrı manifesti yeniden yazar, gerekli tüm kapsamı tek çağrıda sağlayın; uzun Blender işler henüz sınırlı. Eksik veya uyumsuz cache açık hata. RC1 örneği: node scripts/rc1-prepare.mjs; node scripts/blender-render.mjs out/resolved-project.json 16,17,18,19,20,21,22,23; node scripts/export-queue.mjs out/jobs.json out.
## Bilinen sınırlar ve güvenlik
Profesyonel sinematik kalite sertifika edilmedi. Basit modeller, sınırlı çevre/skin/derinlik/DOF, raster ayrıntısı, kamera ve materyal panelleri eksik. 4K tek kare tarihi V0.18 kabulü, tam 4K video değil. Gerçek GPU/uzun proje/uzun bellek testi yok. Cache limitleri yalnız saklanan veriler için; toplam RAM veya güvenlik sandbox garantisi değildir. Harici medya, doğal dil modeli, canlı sesli önizleme, drag/drop timeline, tarayıcı doğrudan MP4, iptal/devam ve dağıtım paketi eksik. Kaynakları ve izinleri doğrulayın. Kullanıcı onayı olmadan V1.0 tag/release yok.

## RC1 doğrulama kaydı
523/523 otomatik test, 18/18 tarayıcı kontrolü, gerçek 2 sn 1080p/12 FPS üç motorlu MP4; Blender bir sabit kaynak karesi. [Actions sonucu](https://github.com/sedathut-sys/SEFA-Motion-Studio-V0.1/actions/runs/46299197270). V1.0 yayımlanmadı, profesyonel kalite ve 4K video kabulü açık.

## RC2-A fiziksel yüzey ayarları
JSON model varlığında render.studioLook ile materials (coat, coatRoughness, ior, anisotropy, anisotropyRotation), shadow (extent,bias,normalBias,mapSize), sunAngle ve pointRadius ayarlanabilir. Three.js shadow ayarları, Cycles fiziksel ışık boyutu; motorlar birebir aynı optik hesap değildir. GLB ve Legacy bu yeni look için desteklenmez. Eski projeler otomatik değiştirilmez. RC2-A henüz kabul edilmedi; RC2-B çevre/model/kamera, RC2-C hareketli Cycles, RC3 kullanılabilirlik, RC4 üretim kabulü. Dört dakikalık video beklemede.

## Kullanıcı kapsam kararı — 720p/1080p
4K hareketli video ve dört dakikalık video kullanıcı kararıyla BEKLEMEDE. Aktif geliştirme/üretim/kabul hedefleri 720p ve 1080p. 4K video RC4 dahil zorunlu kabul şartı değildir. Önceki 4K profil kodu ve tarihsel tek kare doğrulaması korunur; 4K veya dört dakikalık video için yeni render yapılmaz. Bu güncel kapsam önceki 4K kabul hedeflerinin yerine geçer; yeniden başlatma yalnız açık kullanıcı onayıyla.

RC2-A teknik doğrulama: 533/533 test, gerçek dört 720p karşılaştırma karesi; [Actions](https://github.com/sedathut-sys/SEFA-Motion-Studio-V0.1/actions/runs/46300969317). Yeni fiziksel look kontrolleri çalışıyor, ancak görsel kalite kabul edilmedi. RC2-B/C bekliyor. 4K hareketli ve dört dakikalık video askıda.
