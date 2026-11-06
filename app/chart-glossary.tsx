const terms=[
 ['Burç','Gezegenin zodyakta bulunduğu bölüm. Her burç 30° genişliğindedir.'],
 ['Ev','Yerleşimin ilişkilendirildiği yaşam alanı. Evleri hesaplamak için doğum saati gerekir.'],
 ['Derece','Gezegenin burç içindeki konumu. Örneğin 12° Terazi, Terazi burcunun içindeki 12. dereceyi gösterir.'],
 ['Orb','İki yerleşim arasındaki açının tam açıdan farkı. Fark küçüldükçe açı tam değerine yaklaşır.'],
 ['R · Retro','Gezegenin doğum anında Dünya’dan bakıldığında geri hareket ediyor görünmesi. Gerçekte yörüngesinde ters yöne dönmez.'],
 ['Whole Sign','Her evin bir burcun tamamını kapsadığı ev sistemi. Yükselenin bulunduğu burç birinci evdir.'],
];
export function ChartGlossary(){
 return <details className="chart-glossary"><summary>Haritadaki terimler ne anlama geliyor?</summary><dl>{terms.map(([term,meaning])=><div key={term}><dt>{term}</dt><dd>{meaning}</dd></div>)}</dl></details>;
}
