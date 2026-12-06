// Catálogo fixo: países (com bandeira no repositório), regiões principais, uvas e aromas.

export const PAISES = [
  { iso: 'ar', nome: 'Argentina', velho_mundo: false },
  { iso: 'br', nome: 'Brasil', velho_mundo: false },
  { iso: 'cl', nome: 'Chile', velho_mundo: false },
  { iso: 'uy', nome: 'Uruguai', velho_mundo: false },
  { iso: 'us', nome: 'Estados Unidos', velho_mundo: false },
  { iso: 'ca', nome: 'Canadá', velho_mundo: false },
  { iso: 'mx', nome: 'México', velho_mundo: false },
  { iso: 'pe', nome: 'Peru', velho_mundo: false },
  { iso: 'bo', nome: 'Bolívia', velho_mundo: false },
  { iso: 'pt', nome: 'Portugal', velho_mundo: true },
  { iso: 'es', nome: 'Espanha', velho_mundo: true },
  { iso: 'fr', nome: 'França', velho_mundo: true },
  { iso: 'it', nome: 'Itália', velho_mundo: true },
  { iso: 'de', nome: 'Alemanha', velho_mundo: true },
  { iso: 'at', nome: 'Áustria', velho_mundo: true },
  { iso: 'gr', nome: 'Grécia', velho_mundo: true },
  { iso: 'hu', nome: 'Hungria', velho_mundo: true },
  { iso: 'ge', nome: 'Geórgia', velho_mundo: true },
  { iso: 'lb', nome: 'Líbano', velho_mundo: true },
  { iso: 'il', nome: 'Israel', velho_mundo: true },
  { iso: 'za', nome: 'África do Sul', velho_mundo: false },
  { iso: 'au', nome: 'Austrália', velho_mundo: false },
  { iso: 'nz', nome: 'Nova Zelândia', velho_mundo: false },
  { iso: 'cn', nome: 'China', velho_mundo: false },
  { iso: 'jp', nome: 'Japão', velho_mundo: false },
];

export const PAIS_POR_ISO = Object.fromEntries(PAISES.map((p) => [p.iso, p]));

export const REGIOES = {
  ar: ['Mendoza', 'Vale de Uco', 'Luján de Cuyo', 'Maipú', 'Salta', 'Cafayate', 'Patagônia', 'Neuquén', 'Río Negro', 'San Juan', 'La Rioja', 'Catamarca'],
  br: ['Serra Gaúcha', 'Vale dos Vinhedos', 'Pinto Bandeira', 'Campanha Gaúcha', 'Serra do Sudeste', 'Campos de Cima da Serra', 'Serra Catarinense', 'São Joaquim', 'Vale do São Francisco', 'Sul de Minas', 'Altos Montes'],
  cl: ['Vale do Maipo', 'Vale de Colchagua', 'Vale de Curicó', 'Vale de Casablanca', 'Vale do Aconcágua', 'Vale de Cachapoal', 'Vale do Maule', 'Vale de Leyda', 'Vale de San Antonio', 'Vale do Limarí', 'Vale do Elqui', 'Itata', 'Bío-Bío'],
  uy: ['Canelones', 'Maldonado', 'Montevidéu', 'Colonia', 'San José', 'Rivera', 'Garzón'],
  us: ['Napa Valley', 'Sonoma', 'Paso Robles', 'Santa Barbara', 'Willamette Valley', 'Columbia Valley', 'Finger Lakes', 'Russian River Valley'],
  ca: ['Niagara Peninsula', 'Okanagan Valley', 'Prince Edward County'],
  mx: ['Valle de Guadalupe', 'Querétaro', 'Coahuila', 'Guanajuato'],
  pe: ['Ica', 'Chincha', 'Arequipa', 'Moquegua', 'Tacna'],
  bo: ['Valle Central de Tarija', 'Tarija', 'Cinti', 'Samaipata'],
  pt: ['Douro', 'Porto', 'Alentejo', 'Vinho Verde', 'Dão', 'Bairrada', 'Lisboa', 'Tejo', 'Península de Setúbal', 'Madeira', 'Açores', 'Trás-os-Montes'],
  es: ['Rioja', 'Ribera del Duero', 'Priorat', 'Rías Baixas', 'Rueda', 'Toro', 'Jerez', 'Penedès', 'Cava', 'La Mancha', 'Bierzo', 'Navarra', 'Jumilla'],
  fr: ['Bordeaux', 'Borgonha', 'Champagne', 'Rhône', 'Loire', 'Alsácia', 'Provence', 'Languedoc', 'Roussillon', 'Beaujolais', 'Chablis', 'Jura', 'Sudoeste'],
  it: ['Toscana', 'Chianti', 'Montalcino', 'Bolgheri', 'Piemonte', 'Barolo', 'Barbaresco', 'Vêneto', 'Valpolicella', 'Prosecco', 'Sicília', 'Puglia', 'Abruzzo', 'Friuli', 'Alto Adige', 'Campânia', 'Sardenha'],
  de: ['Mosel', 'Rheingau', 'Pfalz', 'Rheinhessen', 'Nahe', 'Baden', 'Franken'],
  at: ['Wachau', 'Kamptal', 'Kremstal', 'Burgenland', 'Steiermark', 'Weinviertel'],
  gr: ['Santorini', 'Nemea', 'Naoussa', 'Creta', 'Peloponeso', 'Macedônia'],
  hu: ['Tokaj', 'Eger', 'Villány', 'Balaton', 'Szekszárd'],
  ge: ['Kakheti', 'Kartli', 'Imereti', 'Racha'],
  lb: ['Vale do Bekaa', 'Batroun', 'Monte Líbano'],
  il: ['Colinas de Golã', 'Galileia', 'Judeia', 'Negev', 'Shomron'],
  za: ['Stellenbosch', 'Franschhoek', 'Paarl', 'Swartland', 'Constantia', 'Walker Bay', 'Elgin'],
  au: ['Barossa Valley', 'McLaren Vale', 'Clare Valley', 'Eden Valley', 'Coonawarra', 'Margaret River', 'Yarra Valley', 'Hunter Valley', 'Tasmânia'],
  nz: ['Marlborough', 'Central Otago', "Hawke's Bay", 'Martinborough', 'Nelson', 'Gisborne'],
  cn: ['Ningxia', 'Shandong', 'Xinjiang', 'Yunnan', 'Hebei'],
  jp: ['Yamanashi', 'Nagano', 'Hokkaido', 'Yamagata'],
};

export const UVAS = [
  // tintas
  'Cabernet Sauvignon', 'Merlot', 'Pinot Noir', 'Syrah', 'Malbec', 'Cabernet Franc', 'Tempranillo', 'Sangiovese',
  'Nebbiolo', 'Grenache', 'Carménère', 'Tannat', 'Zinfandel', 'Primitivo', 'Petit Verdot', 'Mourvèdre', 'Carignan',
  'Barbera', 'Dolcetto', 'Montepulciano', "Nero d'Avola", 'Aglianico', 'Corvina', 'Rondinella', 'Gamay', 'Pinotage',
  'Touriga Nacional', 'Touriga Franca', 'Tinta Roriz', 'Baga', 'Castelão', 'Trincadeira', 'Alicante Bouschet',
  'Aragonez', 'Bonarda', 'Criolla', 'País', 'Marselan', 'Teroldego', 'Ancellotta', 'Lambrusco', 'Negroamaro',
  'Mencía', 'Monastrell', 'Garnacha', 'Graciano', 'Xinomavro', 'Agiorgitiko', 'Saperavi', 'Blaufränkisch',
  'Zweigelt', 'Kadarka', 'Petite Sirah', 'Cinsault', 'Shiraz', 'Isabel', 'Bordô',
  // brancas
  'Chardonnay', 'Sauvignon Blanc', 'Riesling', 'Pinot Grigio', 'Pinot Blanc', 'Gewürztraminer', 'Viognier', 'Chenin Blanc',
  'Sémillon', 'Moscato', 'Moscatel', 'Torrontés', 'Albariño', 'Alvarinho', 'Verdejo', 'Grüner Veltliner', 'Glera',
  'Trebbiano', 'Vermentino', 'Garganega', 'Fiano', 'Greco', 'Falanghina', 'Arinto', 'Encruzado', 'Loureiro',
  'Fernão Pires', 'Antão Vaz', 'Godello', 'Macabeo', 'Xarel·lo', 'Parellada', 'Assyrtiko', 'Furmint', 'Rkatsiteli',
  'Marsanne', 'Roussanne', 'Muscadet', 'Pinot Meunier', 'Malvasia', 'Riesling Itálico', 'Gouveio', 'Palomino', 'Pedro Ximénez',
];

export const AROMAS = [
  ['frutas_negras', 'Frutas negras'],
  ['frutas_vermelhas', 'Frutas vermelhas'],
  ['citricos', 'Cítricos'],
  ['frutas_tropicais', 'Frutas tropicais'],
  ['floral', 'Floral'],
  ['herbaceo', 'Herbáceo'],
  ['especiarias', 'Especiarias'],
  ['madeira', 'Madeira'],
  ['tostado', 'Tostado'],
  ['terroso', 'Terroso'],
  ['mineral', 'Mineral'],
];
export const AROMA_NOME = Object.fromEntries(AROMAS);

export const TIPOS = [
  ['tinto', 'Tinto'],
  ['branco', 'Branco'],
  ['rose', 'Rosé'],
  ['espumante', 'Espumante'],
  ['outro', 'Outro'],
];
export const TIPO_NOME = Object.fromEntries(TIPOS);

export const SENSORIAL = [
  ['corpo', 'Corpo'],
  ['acidez', 'Acidez'],
  ['taninos', 'Taninos'],
  ['docura', 'Doçura'],
];
export const NIVEIS = [
  ['baixo', 'Baixo'],
  ['medio', 'Médio'],
  ['alto', 'Alto'],
];
export const NIVEL_NOME = Object.fromEntries(NIVEIS);
