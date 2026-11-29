# SEFA Motion Studio V0.11.1

Bağımsız 20 saniyelik Galaksi Savaşları: Son Filo konsept fragmanı. 1280×720, 30 FPS, 600 kare, özgün sentezlenmiş ses; gerçek oyun içi kayıt değildir. Özel oyun depolarına ait kaynaklar kullanılmaz.

## Çalıştırma
Node.js 22 ve Python 3 ile `npm install`, ardından `npm run studio` veya `npm run render`. Ses dosyası deterministik olarak scripts/score.py ile oluşturulur; önceki yerel önizlemenin sesinden farklıdır. Tarayıcı önizlemesi için `python3 scripts/score.py` ve `python3 -m http.server 8000`, ardından /preview.html.

## Actions
Render Son Filo MP4: ilk workflow dosyası yüklenince ve bu dosya değişince otomatik; diğer zamanlarda yalnızca elle Run workflow. Standart Linux, 15 dakika sınırı, 2 render worker. MP4 teknik doğrulama: ffprobe ile süre, codec, çözünürlük, FPS, 600 kare, AAC; ffmpeg ile tam decode. Artifact 1 gün saklanır. Ücretli API, Codex ve özel depo kaynakları kullanılmaz.

Remotion bireysel lisans şartları: https://www.remotion.dev/license. İlk kurulumda npm bağımlılıkları indirilir; lock dosyası henüz oluşturulmamıştır. GitHub Actions başarısı ancak çalışma sonucu görüldüğünde kabul edilir.

## V0.2
V0.1 korunur: `archive/v0.1` dalı. Yeni sahne: CPU üzerinde perspektif izdüşümlü 3D gemi geometrileri, prosedürel nebula ve gezegen dokuları, metal yüzey ışıkları, motor izleri, dört kamera sekansı. Kaynaklar tamamen özgün; gerçek oyun görüntüsü değildir. Ses ve teknik format korunur. 9/10 görsel kalite hedeftir, doğrulanmış puan değildir.

## V0.3 sistem motoru
`npm test`, `npm run studio`, `npm run render:probe`. Son Filo eski çizicisi adaptörde korunur; yeni projeler src/engine modüllerini kullanır. Yol haritası: PROJE_DURUMU.md. Probe sessiz, 640×360, 90 kare. Genel 3D model sistemi V0.4 kapsamındadır.

## V0.4
`npm test`, `npm run render:model-probe`. ModelProbe: iki farklı model, 4 sn, 640×360, 30 FPS. Model sistemi src/engine/3d; JSON veya JS nesnesi ile geometry/material/texture/nodes, OBJ metni. CPU çizici temel yüzey gölgelemesi ve affine UV eşleme kullanır; glTF/GLB, PBR, z-buffer ve gerçek gölge henüz yok. V0.3 ve V0.2 kaynakları korunur.

Yerel dosya içe alma: `await loadModelFile(file)` ile .obj veya .json; File nesnesi tarayıcı dosya seçicisinden sağlanabilir. Henüz görsel dosya seçme paneli yok.

## V0.5
`npm test`, `npm run render:light-probe`. Yeni `src/engine/3d/raster.mjs` yolu piksel derinlik tamponu, perspektif doğru UV, GGX/Schlick doğrudan ışık, BVH sert gölge ve analitik çevre yansıması sağlar. Eski çizici korunur. Tam ışın izleme, gerçek sahne yansımaları, yumuşak gölgeler, GI ve GPU hızlandırması yok.

## V0.6
`npm test`, `npm run render:camera-probe`. `camera.mjs`: dünya uzayında kamera, orbit, takip, FOV/zoom, roll, ortografik, shot ve dissolve. `focus.mjs`: yaklaşık derinlik odak filtresi. `raster.mjs` opsiyonel camera veya `renderCameraSequence` kullanır. Kamera track kareleri proje yerel zamanında tanımlanır. Önceki varsayılan raster yolu korunur.

## V0.7
`npm test`, `npm run render:fx-probe`. `src/engine/fx`: `effectPreset(name,{seed,start,end,position,overrides})`, `evaluateEmitters(emitters,seconds)`, `drawParticles(ctx,particles,{camera,width,height,scale})`. 3B fizik ve 2B/3B kamera projeksiyonlu Canvas efektleri; yatay zemin çarpışması, hacimsel simülasyon veya mesh örtülmesi yok. 4 sn dört panelli FxProbe.

## V0.8
`npm test`, `npm run render:motion-probe`. `src/engine/motion`: quaternion, `skeleton`, `forwardKinematics`, `applyTwoBoneIK`, `motionClip`, `sampleClip`, `crossfade`, `motionLibrary`, `bindModel`. Genel karakter ve mekanik nesne hiyerarşileri için rigid model bağlama; yumuşak mesh skinning, eklem limitleri, fiziksel yürüyüş ve glTF animasyonu henüz yok.

## V0.9
`npm test`, `npm run render:audio-probe`. `src/engine/audio`: generateMusic, effectEvent, mixScore, encodeWav, analyzeMix, beatGrid, frameSync. 48 kHz stereo WAV ve Remotion AAC MP4; 5 bağımsız track, orijinal sentez. Beat-grid senkronu; PCM enerji onset analizi yaklaşık. Dış ses importu, surround ve gelişmiş mastering yok.

### V0.9 ses senkronizasyonu
Remotion ham MP4 üretiminden sonra `node scripts/sync-audio.mjs out/audio-probe.mp4 public/audio-probe.wav out/audio-probe-synced.mp4` kullan (FFmpeg ve FFprobe gerekir). Video akışı yeniden kodlanmaz. `python3 scripts/verify-audio-probe.py` iki kanal korelasyonunu, süreyi, video akış hash'ini ve sekiz ritim vuruşunu kontrol eder. Audio acceptance workflow manuel çalıştırılır; ham ve senkronlu dosya ayrı tutulur.

## V0.10
`npm test`, `npm run render:type-probe`. `src/engine/type`: `layoutText`, `textMotion`, `glyphState`, `drawKineticText`, `drawLogo`, `extrudeMask`, `textMesh`, `textModel`. Harf/kelime animasyonları, vektör logo ve gerçek maskeden 3D extrusion. Karmaşık script shaping, font outline/bevel ve SVG import yok.

## V0.11
`npm test`, `npm run render:timeline-probe`, `node scripts/sync-audio.mjs out/timeline-probe-raw.mp4 out/timeline.wav out/timeline-probe.mp4`. `src/engine/timeline`: versioned JSON, immutable edits, scenes/overlap, clip/source frames, ordered visual layers and audio tracks. Raster images and predecoded frame sequences, not direct external MP4 decoding. GUI later. All previous compositions retained.

## V0.11.1 A–B (technical verification passed; user acceptance pending)
`src/engine/render/session.mjs`: backend selection, explicit failure, prepare/draw/dispose. `three.mjs`: direct Three.js WebGL adapter for model3d, embedded uncompressed GLB, PBR, room environment, shadows and shared camera/keyframes. `npm run still:render-probe` renders one frame using swangle; no GPU guarantee. Legacy entry and all previous modules remain unchanged. Other renderers (rig3d, extrudedText, FX) still use legacy paths; Blender deferred.

CI: 234/234 tests, three real 720p stills. See PROJE_DURUMU.md for limitations and artifact. Lock generated in CI artifact, not committed yet.

## V0.11.1 C — Cycles (technical verification passed; user acceptance pending)
`node scripts/blender-render.mjs project.json 12,15` prepares only requested Blender model3d source frames, using shared camera, world matrices and material/light values, a canonical packet SHA-256 and PNG checksum. Blender 4.5.16 CPU, RGBA, AgX, denoise, procedural studio environment. `src/engine/render/blender.mjs` loads verified pre-rendered frames through the common session. `npx remotion still src/blender-probe.jsx BlenderRenderProbe out/blender.png --frame=12 --gl=swangle` tests timeline compositing. Missing/corrupt frames fail explicitly. GLB import, full animations, physical GPU, rig/FX shared depth and exact cross-engine light/texture equivalence are outside C. Lock restored from accepted A–B artifact by CI.

C verified: 253/253 tests; exact A–B dependency lock committed, npm ci. Cache schema v2 uses canonical input JSON + source frame, not evaluated floating-point matrices. Initial CI generated one real CPU PNG; recovery reused exact PNG and verified Remotion compositing without another Blender render. See PROJE_DURUMU.md.

## V0.11.1 D — shared visual asset library (technical verification passed; user acceptance pending)
`node scripts/build-asset-library.mjs` builds original local JSON/GLB models, PNG PBR maps, scalar materials and Radiance HDRI with size/SHA-256/provenance manifest in `public/library`. `createAssetLibrary` and `resolveLibraryProject` verify local bytes and resolve references before common session preparation. `qualitySettings` defines preview/standard/cinematic presets; they are settings, not a speed or quality guarantee. Three.js optional resource hook loads PBR maps and HDRI PMREM; Legacy and Blender retain portable JSON + scalar PBR support. Explicit errors for unsupported GLB/file maps/HDRI in other backends. `npx remotion still src/asset-probe.jsx AssetQualityProbe out/asset-library.png --frame=12 --gl=swangle` tests the new path. Assets are original procedural fixtures, no external licensing claim. No video render in D.

D verified: 277/277 tests, 14 committed local assets, one real 720p Three.js/Remotion still, exact dependency lock retained. See PROJE_DURUMU.md for scope, cache bug recovery and limitations.

## V0.11.1 E — render selection and benchmark (technical verification passed; user acceptance pending)
`selectEngine` / `planRenderProject`: capability constraints, explicit engine, availability, offline control, quality goal, optional scene-specific measured budgets; never silently discard unsupported asset requirements. E benchmark reuses the three verified frame-12 references, produces frame 42 once per engine, records command wall time and sampled process-tree summed RSS, compares image motion and shared camera/transform inputs. No claim of physical equivalence, continuous video, or guaranteed performance. Historical artifacts expire after one day; reruns of this comparison need the reference files.

E verified: 296/296 tests, three reused frame-12 stills, three new frame-42 source renders, measured command time and approximate process-tree RSS. See PROJE_DURUMU.md for measured results and limitations.

## V0.11.1 F — integrated production acceptance (technical verification; user acceptance pending)
`prepareProductionProject` combines selection and library resolution; `createProductionSession` checks required offline source frames before rendering and registers the existing backends. Explicit `sourceHold` supports offline stills with independent timeline animation, not continuous Cycles 3D animation. The general three-scene acceptance fixture tests the shared timeline, GLB/PBR/HDRI, Legacy model/rig/FX, typography/logo, cached Blender frame, and stereo audio. Preview first; short MP4 only after visual inspection. Existing engines and entry points preserved.

F: 312/312 tests, three verified preview stills, 90/90 rendered and encoded frames; initial video CI mux argument failed, fixed for future manual dispatch. Final 3-second stereo MP4 verified locally without re-render. See PROJE_DURUMU.md for hashes and visual limitations. V0.11.1 accepted and archived; V0.12 started.

## V0.12 — reusable parameter templates (technical verification passed; user acceptance pending)
V0.11.1 accepted with local MP4 verification, archive/v0.11.1. V0.12 adds five declarative templates (`ad`, `game`, `product`, `logo`, `social`), themes, validated JSON requests, model/material/environment/shape-logo references, custom generated score and sound, exact weighted scene timing, optional cut/dissolve/wipe, title overlap avoidance, and common production plan. `node scripts/template-build.mjs request.json out/template` exports request, timeline, plan, stereo WAV. `npx remotion studio src/template-entry.jsx` opens separate template entry; `npx remotion still src/template-entry.jsx TemplateProduct out/template.png --frame=30 --gl=swangle`. For Blender, prepare required offline frames separately; no automatic Blender frame generation by template player. No new dependencies. package.json/version and lock kept byte-identical as requested; V0.12 is the logical project version. Old entries preserved.

V0.12 verified: 338/338 tests, five timeline JSON projects, one real still and one 90-frame stereo MP4, both Actions successful. See PROJE_DURUMU.md for SHA-256, scope and limitations. V0.12 accepted and archived; V0.13 started.

## V0.13 — reusable campaign production (technical verification passed; user acceptance pending)
V0.12 accepted and archived. `src/engine/ads` compiles brand identity, product catalog, explicit copy/offer/CTA, six reusable blocks, four camera recipes, three formats, per-product materials and environment, contrast advisories and scene-aligned sound into the existing V0.12 template/timeline and common production plan. `node scripts/campaign-build.mjs request.json out/campaign` exports normalized request, project, plan and stereo WAV. `npx remotion studio src/campaign-entry.jsx` opens separate campaign compositions. Two real stills planned, no full MP4 by default. No external media imports, voice-over, factual marketing claim verification, optical DOF guarantee, or automatic Blender cache generation. Existing engines/dependency lock kept unchanged; logical version V0.13.

V0.13 verified: 369/369 tests, two independent brand campaigns with actual 16:9 and 9:16 Three.js stills, two 6-second stereo WAVs, one successful Actions. No MP4 produced; see PROJE_DURUMU.md for hashes, scope and visual limitations. V0.14 not started.

## V0.14 — reusable game trailer production (technical verification passed; user acceptance pending)
V0.13 accepted and archived. Trailer compiler uses V0.12 templates and V0.13 shot recipes, five reusable blocks, six movement clips, deterministic blended rigid character pose sequences, three original procedural 2D environment plates/weather, action marker-aligned FX/audio, typography, logos and common engine planning. `node scripts/trailer-build.mjs request.json out/trailer` exports JSON/plan/WAV. `npx remotion studio src/trailer-entry.jsx` opens separate compositions. Character uses Legacy rigid joints; model reveal uses common engine selection. No deformable skinning, game engine capture, physically integrated 3D environment, external media import, or automatic Blender source generation. Three sample stills planned; no full video by default.

V0.14 verified: 399/399 tests, two independent projects, three real stills, two 6-second stereo WAVs, one successful Actions. No video or new Cycles render; see PROJE_DURUMU.md for scope and visual limitations. V0.15 not started.

## V0.15 — reusable product and social production (technical verification passed; user acceptance pending)
V0.14 accepted and archived. V0.15 adds five blocks (showcase, turntable, features, infographic, CTA) using existing campaign/template/timeline and common engine selection. Configurable conservative safe margins for 16:9, 9:16 and 1:1; automatic card grid, estimated grapheme text fit, 360-degree camera path, numeric bars with exact proportional width and staggered segment reveal. Values are authored input, not fabricated claims. `node scripts/social-build.mjs request.json out/social` exports project/plan/stereo WAV; `npx remotion studio src/social-entry.jsx` opens separate compositions. Safe margins are configurable design presets, not official social platform specifications. Four stills planned, no full video by default; earlier engines and dependency lock unchanged.

V0.15 verified: 424/424 tests, two independent projects, four actual stills, two 6-second stereo WAVs, one successful Actions. No full video; see PROJE_DURUMU.md for safe-area assumptions, hashes and visual limitations. V0.16 not started.

## V0.16 — local visual editor (technical verification passed; user acceptance pending)
Run `npm ci` then `node scripts/editor-server.mjs`, open http://127.0.0.1:4173. Native browser modules, no extra dependencies. Shared timeline JSON, live canvas, model library, property and keyframe editing, audio tracks, undo/redo and JSON/WAV export. Playback is visual only; audio WAV is separate. Blender requires prepared offline cache. No MP4 export from editor yet. Existing Remotion entries remain unchanged.

V0.16 verified: 443/443 tests and nine real Chrome browser checks, actual editor screenshot and exact JSON save/load. First browser assertion failed due to ambiguous selector; fixed and rerun successful. See PROJE_DURUMU.md for limitations. V0.17 not started.

## V0.17 — structured text and JSON commands (technical verification passed; user acceptance pending)
Open the local editor and Commands dialog. Example: `oluştur; şablon=ürün; süre=6; biçim=dikey; motor=three` or `create; template=logo; seconds=4; title="HELLO"`. Text supports strict create template/edit key-value syntax; JSON version 1 supports template/campaign/trailer/social/blank creation and up to 40 editor operations. Validate and inspect plan before applying. Commands use existing engine/library validation, not AI or arbitrary natural language. `node scripts/command-build.mjs command.txt output.json [existing.json]`. Blender cache coverage required; actual pixel rendering remains a separate check. No dependencies added.

V0.17 verified: 471/471 tests, 16 real browser checks, actual command panel and generated Three.js preview. Two initial browser failures corrected; final Actions succeeded. See PROJE_DURUMU.md for limitations. V0.18 not started.

## V0.18 — local high-resolution export (technical verification passed; user acceptance pending)
Editor exports a render job JSON (resolution/FPS/quality). Run `node scripts/export-queue.mjs job.json out/export` with npm ci, FFmpeg and FFprobe. Accepts single job or [{id,job}] queue. Fits source aspect with letterboxing, scales coordinates and native model3d viewport (or source option); rig/raster source detail retained. FPS conversion samples existing source frames and rejects non-integral output duration. CRF or target bitrate, AAC, sequential queue, estimated buffer/pixel-frame limits and subprocess timeout. Not a hard RAM guarantee. Blender native resolution requires matching precomputed cache. No browser-direct MP4; local CLI writes and validates actual MP4. 4K still and one short 1080p video planned.

V0.18 verified: 497/497 tests, actual 4K still and one-second 1080p/24 FPS H.264/AAC export, sequential queue and sync checks. First Actions failed before rendering because FFmpeg was absent; second successful. No 4K MP4 or actual peak RAM claim. See PROJE_DURUMU.md. V0.19 not started.

## V0.19 — performance and resource reuse (technical verification passed; user acceptance pending)
Bounded derived asset LRU, defensive copies, coalesced reads, reuse prepared model sessions for unchanged model props and FPS, invalidate on model or engine change, recheck Blender coverage, last-frame canvas cache, offline hash deduplication, single export plan validation and bounded WAV cache per queue. No quality setting reductions. Same-scene browser benchmark against archived V0.18; measured task time and sampled Linux process RSS/CPU, not GPU or full export performance guarantees. Existing dependencies unchanged.

V0.19 verified: 514/514 tests, 16 real browser regression checks, four same-scene V0.18/V0.19 runs, identical sampled canvas hashes. Mean edit-ready 209.82 to 7.52 ms for this workload; sampled RSS essentially unchanged, JS heap snapshot increased. No full export speed claim or new MP4. See PROJE_DURUMU.md for method and limitations. V1.0 not started.

## V1.0 pre-release RC1 (technical checks passed; not released)
See [KULLANIM_KILAVUZU.md](KULLANIM_KILAVUZU.md). Audit fixes: bounded raw asset cache, offline sourceHold/request identity consistency, failed-session and Three resource cleanup, local server path containment, queue output collision guard and hashed WAV cache key. Mixed-engine 1080p audio/marker acceptance planned, 4K moving video and professional visual quality remain separate gates. No tag/release before user approval.

RC1 verified: 523/523 tests, 18 browser checks, one actual Cycles source frame and mixed-engine 1080p H.264/AAC MP4 with encoded marker/audio onset check. Professional visual quality and 4K moving video remain unaccepted. No V1.0 release/tag. See PROJE_DURUMU.md.

## RC2-A — opt-in physical studio look (verification pending)
Approved audit roadmap RC2 quality, RC3 usability, RC4 production acceptance. `applyStudioLook(project,{finish:'coated'|'satin',shadowMapSize:2048})` for JSON model assets. Three physical clearcoat/IOR/anisotropy and shadow controls; Cycles Principled coat/IOR/anisotropy and light angular size. No claim of identical physical response between engines; old look unchanged unless opted in. Four matched stills planned, no video. 4K video production suspended. No V1.0 release.

## Kullanıcı kapsam kararı — 720p/1080p
4K video üretimi ve 4K videoya ilişkin çalışmalar kullanıcı kararıyla BEKLEMEDE. Aktif geliştirme/üretim/kabul hedefleri 720p ve 1080p. 4K video RC4 dahil zorunlu kabul şartı değildir. Önceki 4K profil kodu ve tarihsel tek kare doğrulaması korunur; 4K video için yeni render yapılmaz. Bu güncel kapsam önceki 4K kabul hedeflerinin yerine geçer; yeniden başlatma yalnız açık kullanıcı onayıyla. Video süresi için ayrı bir kullanıcı kısıtı yoktur; mevcut teknik süre ve kaynak limitleri ayrı konudur.

RC2-A teknik doğrulama: 533/533 test, gerçek dört 720p karşılaştırma karesi; [Actions](https://github.com/sedathut-sys/SEFA-Motion-Studio-V0.1/actions/runs/46300969317). Yeni fiziksel look kontrolleri çalışıyor, ancak görsel kalite kabul edilmedi. RC2-B/C bekliyor. 4K video askıda.

## RC2-B cinematic environments (technical verification passed; user acceptance pending)
Portable parametric roundedBox/torus/cyclorama with explicit normals, three new original library model recipes, studio/daylight lighting presets and camera framing/orbit/dolly/reveal. Rectangular area lights in Three (no area shadows) and Cycles; Three-only distance fog. Model catalog generator `node scripts/build-rc2-library.mjs` appends extension entries without changing original 14 base records. Active 720p/1080p; 4K video production suspended.

RC2-B verified: 553/553 tests, five real 720p stills, two Cycles sources. Rounded edges and lighting improve appearance but the cyclorama edge remains visible, outdoor fog is non-volumetric and geometry simple. Professional quality not accepted. RC2-C pending user approval. 4K video production suspended.

## RC2-C moving Cycles (verification pending)
Camera coverage-aware open sweep, subject hierarchy and light animation, motion planning with source budgets and chunk manifest aggregation. `node scripts/blender-motion.mjs job.json out/motion-prep public/blender-cache 24` then `node scripts/export-queue.mjs job.json out/export`. Only 720p/1080p motion profiles active. No sourceHold in motion planner. Sequential exclusive cache directory use; not a parallel-safe or streaming decoder. Verification pending; no release.

## RC3-A external media (verification pending)
RC2-C verified and accepted: 569 tests, 12 independent Cycles frames and 720p audio MP4. Local browser media picker normalizes PNG/JPEG/WebP, MP4/WebM video-only, WAV/MP3/Ogg audio (browser codec dependent) into bounded portable RGBA/PCM JSON assets, with existing timeline and export pipeline. Input 32 MiB, asset 8 MiB, aggregate 16 MiB, video 10 seconds at 12 FPS, audio 30 seconds. These are technical import limits, not a user-imposed project duration limit. No new dependency. 4K video suspended; RC3-B not started; no release. Verification pending.

RC3-A verification: 581/581 tests, 6/6 actual Chrome checks, actual 1-second 720p H.264/AAC MP4. Original CI failed final single-pixel check because the authored title overlays the image; corrected region-based verifier passed on the downloaded original artifact without rerendering. No new green CI claim. PNG/WebM/WAV actually verified; other candidate codecs pending. User acceptance pending. Web-first deployment planned for RC4, independent of GitHub Actions.

## RC3-B advanced editor (verification pending)
RC3-A accepted and archived. Frame-based pointer drag/trim, same-scene visual lane/audio lane moves, atomic undo, scene transition timing, asset management and WebAudio-clock preview through the shared timeline mixer. Existing render contract and three engines preserved. Actual MP3/H.264 MP4 and editor acceptance pending; no new production render planned. Long-media streaming/proxy/storage and public web deployment remain future RC4 work. 720p/1080p active; 4K video suspended. No new dependency or paid service.

RC3-B verification: corrected Actions 46314000313 passed all 594 tests and 13 real Chrome checks (actual H.264 MP4/MP3 import, pointer drag/trim, cross-layer move, exact undo/redo, audio-clock preview, scene timing, portable reload and export job contract). Original failed fixture test retained. Artifact 15331265682 includes actual screenshot and project JSON. No new studio render. User acceptance pending; long media and RC4 web deployment remain future work.
