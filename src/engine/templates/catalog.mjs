// Declarative reusable presets. No render engine code in the catalog.
export const themes=Object.freeze({
 midnight:{background:'#111b2a',panel:'#20344b',text:'#f1f7ff',accent:'#56c7e4',muted:'#aac0d6'},
 ember:{background:'#21151b',panel:'#3e2530',text:'#fff5ed',accent:'#f0a95b',muted:'#d9bdac'},
 paper:{background:'#e8edf3',panel:'#ccd7e4',text:'#17263b',accent:'#176a99',muted:'#40566d'}
});
const scene=(id,layout,title,subtitle,weight=1)=>({id,layout,title,subtitle,weight});
export const templates=Object.freeze({
 ad:{title:'Reklam',theme:'ember',width:1280,height:720,seconds:6,scenes:[scene('hook','headline','FARKI KEŞFET','Yeni bir deneyim'),scene('offer','showcase','TASARIM VE KALİTE','Her ayrıntı düşünülerek'),scene('cta','brand','ŞİMDİ KEŞFET','Markanızı burada tanıtın')],model:'speaker-display',bpm:120,effect:'chime'},
 game:{title:'Oyun fragmanı',theme:'midnight',width:1280,height:720,seconds:6,scenes:[scene('intro','headline','YENİ BİR DÜNYA','Maceraya hazır ol'),scene('action','action','GÜÇ SENDE','Keşfet ve ilerle',2),scene('end','brand','OYUN BAŞLIYOR','Yakında')],model:'modular-device',bpm:144,effect:'impact'},
 product:{title:'Ürün',theme:'midnight',width:1280,height:720,seconds:6,scenes:[scene('hero','showcase','FORM VE MALZEME','Detayları keşfet',2),scene('features','headline','ÖZENLE TASARLANDI','Kalite her ayrıntıda'),scene('brand','brand','YENİ NESİL','Ürününüz burada')],model:'speaker-display',bpm:108,effect:'chime'},
 logo:{title:'Logo',theme:'midnight',width:1280,height:720,seconds:3,scenes:[scene('reveal','brand','MARKANIZ','Birlikte daha ileri')],model:null,bpm:100,effect:'chime'},
 social:{title:'Sosyal medya',theme:'paper',width:720,height:1280,seconds:6,scenes:[scene('hook','headline','YENİLİĞİ GÖR','Bugün keşfet'),scene('story','showcase','SENİN İÇİN','Her yerde yanında',2),scene('cta','brand','TAKİP ET','Daha fazlası için')],model:'studio-pedestal',bpm:126,effect:'whoosh'}
});
