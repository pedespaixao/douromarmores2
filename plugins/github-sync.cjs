/**
 * Vite Plugin: GitHub Sync
 * Baixa TODOS os arquivos-fonte diretamente do GitHub usando Node.js (https module)
 * sem passar por parser de HTML, durante o build.
 *
 * Repo: https://github.com/pedespaixao/douromarmores.git
 */
const https = require("https");
const http = require("http");
const fs = require("fs");
const path = require("path");

const GITHUB_RAW_BASE =
  "https://raw.githubusercontent.com/pedespaixao/douromarmores/main/";
const PARTE_COUNT = 29;

// Arquivos-fonte do projeto que devem ser baixados do GitHub
const SOURCE_FILES = [
  "src/data/assets.ts",
  "src/data/faq.ts",
  "src/components/ProjectsSection.tsx",
  "src/components/FaqSection.tsx",
  "src/index.css",
  "src/main.tsx",
  "src/assets/watermark.svg",
  "src/utils/cn.ts",
  "favicon.svg",
];

function httpsGet(url) {
  return new Promise((resolve, reject) => {
    const proto = url.startsWith("https") ? https : http;
    proto
      .get(url, { headers: { "User-Agent": "Node.js github-sync-plugin" } }, (res) => {
        if (
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location
        ) {
          return httpsGet(res.headers.location).then(resolve).catch(reject);
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
        }
        let data = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => resolve(data));
        res.on("error", reject);
      })
      .on("error", reject);
  });
}

function downloadFile(repoPath) {
  const url = `${GITHUB_RAW_BASE}${repoPath}`;
  return httpsGet(url);
}

function postProcess(source) {
  // Fix: descByPage missing closing and variable definitions
  const descByPagePattern =
    /("bancada-preto-sao-gabriel-sao-paulo":\s*"Bancada em Preto São Gabriel em São Paulo para cozinhas, áreas gourmet e lavabos com alta resistência, baixa manutenção e acabamento premium\.",)\s*\n\s*\r?\n(\s*document\.title = currentTitle;)/;

  if (descByPagePattern.test(source)) {
    console.log("[github-sync] Aplicando correção: fechando descByPage e adicionando variáveis SEO...");
    const seoBlock = [
      '      "cuba-esculpida-marmore-sao-paulo": "Cuba Esculpida em Mármore em São Paulo | Douro Mármores",',
      '      "lavatorio-quartzito-sao-paulo": "Lavatório em Quartzito em São Paulo | Douro Mármores",',
      '      "ilha-dekton-sao-paulo": "Ilha em Dekton em São Paulo | Douro Mármores",',
      '      "churrasqueira-quartzito-sao-paulo": "Churrasqueira em Quartzito em São Paulo | Douro Mármores",',
      '      "revestimento-lareira-marmore-sao-paulo": "Revestimento de Lareira em Mármore em São Paulo | Douro Mármores",',
      '      "escada-quartzito-sao-paulo": "Escada em Quartzito em São Paulo | Douro Mármores",',
      '      "bancada-porcelanato-sao-paulo": "Bancada em Porcelanato em São Paulo | Douro Mármores",',
      '      "bancada-area-gourmet-sao-paulo": "Bancada para Área Gourmet em São Paulo | Douro Mármores",',
      '      "lavatorio-marmore-sao-paulo": "Lavatório em Mármore em São Paulo | Douro Mármores",',
      '      "bancada-lavabo-sao-paulo": "Bancada para Lavabo em São Paulo | Douro Mármores",',
      '      "soleira-peitoril-sao-paulo": "Soleiras e Peitoris em São Paulo | Douro Mármores",',
      '      "mesa-pedra-sao-paulo": "Mesa em Pedra em São Paulo | Douro Mármores",',
      '      "nicho-marmore-sao-paulo": "Nicho em Mármore em São Paulo | Douro Mármores",',
      '      "pia-esculpida-sao-paulo": "Pia Esculpida em São Paulo | Douro Mármores",',
      '      "bancada-ilha-cozinha-sao-paulo": "Bancada para Ilha de Cozinha em São Paulo | Douro Mármores",',
      '      "pedra-para-cozinha-sao-paulo": "Pedra para Cozinha em São Paulo | Douro Mármores",',
      '      "marmoraria-perto-de-mim-sao-paulo": "Marmoraria Perto de Mim em São Paulo | Douro Mármores",',
      '      "banheiro-quartzo-sao-paulo": "Banheiro em Quartzo em São Paulo | Douro Mármores",',
      '      "lavatorio-sob-medida-sao-paulo": "Lavatório Sob Medida em São Paulo | Douro Mármores",',
      '      "painel-marmore-sao-paulo": "Painel em Mármore em São Paulo | Douro Mármores",',
      '      "area-gourmet-granito-sao-paulo": "Área Gourmet em Granito em São Paulo | Douro Mármores",',
      '      "bancada-cozinha-sob-medida-sao-paulo": "Bancada de Cozinha Sob Medida em São Paulo | Douro Mármores",',
      '      "bancada-banheiro-sao-paulo": "Bancada de Banheiro em São Paulo | Douro Mármores",',
      '      "nicho-banheiro-sao-paulo": "Nicho de Banheiro em São Paulo | Douro Mármores",',
      '      "cuba-esculpida-sao-paulo": "Cuba Esculpida em São Paulo | Douro Mármores",',
      '      "lareira-marmore-sao-paulo": "Lareira em Mármore em São Paulo | Douro Mármores",',
      '      "mesa-quartzito-sao-paulo": "Mesa em Quartzito em São Paulo | Douro Mármores",',
      '    };',
      '',
      '    const siteName = "Douro Mármores";',
      '    const siteUrl = typeof window !== "undefined" ? `${window.location.origin}` : "https://douromarmores.com.br";',
      '    const seoKeywords = ["marmoraria São Paulo","mármores","granitos","quartzitos","quartzo","bancadas sob medida","Dekton","Silestone","lavatórios","escadas","painéis","cozinhas","banheiros","área gourmet","Douro Mármores","marmoraria","pedra natural"];',
      '    const currentTitle = titles[page] || baseTitle;',
      '    const currentDescription = descByPage[page] || descBase;',
      '    const canonicalUrl = `${siteUrl}?p=${page}`;',
      '    const ogImage = ASSETS.hero.bgImage;',
      '    const seoAreas = ["São Paulo","Grande São Paulo","Zona Sul","Zona Norte","Zona Leste","Zona Oeste","Centro"];',
      '',
    ].join('\n');

    source = source.replace(descByPagePattern, `$1\n${seoBlock}$2`);
  }

  return source;
}

async function syncPartes(projectRoot) {
  console.log("[github-sync] Baixando parte1.txt até parte29.txt do GitHub...");
  const partes = [];

  for (let i = 1; i <= PARTE_COUNT; i++) {
    const fileName = `parte${i}.txt`;
    try {
      const content = await downloadFile(fileName);
      partes.push({ index: i, content });
    } catch (err) {
      console.warn(`[github-sync] Aviso: Falha ao baixar ${fileName}: ${err.message}`);
    }
  }

  if (partes.length === 0) {
    throw new Error("[github-sync] Nenhuma parte foi baixada com sucesso!");
  }

  // Deduplicar partes com conteúdo idêntico consecutivo
  const deduped = [partes[0]];
  for (let i = 1; i < partes.length; i++) {
    if (partes[i].content !== partes[i - 1].content) {
      deduped.push(partes[i]);
    } else {
      console.log(`[github-sync] Parte${partes[i].index}.txt é duplicata — pulando.`);
    }
  }

  let combined = deduped.map((p) => p.content).join("\n");
  combined = postProcess(combined);

  const outputPath = path.resolve(projectRoot, "src", "App.tsx");
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, combined, "utf8");
  console.log(`[github-sync] ✅ App.tsx (${combined.length} bytes, ${deduped.length} partes)`);
}

async function syncSourceFiles(projectRoot) {
  console.log("[github-sync] Baixando arquivos-fonte do GitHub...");
  
  for (const filePath of SOURCE_FILES) {
    try {
      console.log(`[github-sync] Baixando ${filePath}...`);
      const content = await downloadFile(filePath);
      const fullPath = path.resolve(projectRoot, filePath);
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, content, "utf8");
      console.log(`[github-sync] ✅ ${filePath} (${content.length} bytes)`);
    } catch (err) {
      console.warn(`[github-sync] Aviso: Falha ao baixar ${filePath}: ${err.message}`);
    }
  }

  // Copiar favicon.svg para public/
  const faviconSrc = path.resolve(projectRoot, "favicon.svg");
  const faviconDest = path.resolve(projectRoot, "public", "favicon.svg");
  if (fs.existsSync(faviconSrc)) {
    fs.mkdirSync(path.dirname(faviconDest), { recursive: true });
    fs.copyFileSync(faviconSrc, faviconDest);
    console.log("[github-sync] ✅ favicon.svg copiado para public/");
  }
}

let _synced = false;

function githubSyncPlugin() {
  const projectRoot = process.cwd();

  return {
    name: "vite-plugin-github-sync",

    async buildStart() {
      if (_synced) return;
      _synced = true;
      try {
        await syncSourceFiles(projectRoot);
        await syncPartes(projectRoot);
      } catch (err) {
        console.error("[github-sync] ERRO:", err.message);
        throw err;
      }
    },

    configureServer() {
      if (!_synced) {
        _synced = true;
        syncSourceFiles(projectRoot).catch((err) =>
          console.error("[github-sync] Dev sync error:", err.message)
        );
        syncPartes(projectRoot).catch((err) =>
          console.error("[github-sync] Dev sync error:", err.message)
        );
      }
    },
  };
}

module.exports = { githubSyncPlugin };
