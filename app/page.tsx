"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "./lib/supabase";
import { useRouter } from "next/navigation";

type Prompt = {
  id: number;
  title: string;
  description: string;
  category: string;
  content: string;
  active: boolean;
  image_url: string | null;
  video_url: string | null;
  media_type: "image" | "video" | "both";

  // Campos usados pelo layout antigo
  image: string;
  type: string;
  platform: string;
  ai: string;
  prompt: string;
};
  function LazyVideo({
  src,
  className,
}: {
  src: string;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: "300px 0px",
      },
    );

    observer.observe(video);

    return () => observer.disconnect();
  }, []);

  return (
    <video
      ref={videoRef}
      src={shouldLoad ? src : undefined}
      autoPlay={shouldLoad}
      loop
      muted
      playsInline
      preload="metadata"
      className={className}
    />
  );
}
export default function Home() {
  const router = useRouter();

  // TODOS OS ESTADOS FICAM AQUI EM CIMA
  const [verificandoAcesso, setVerificandoAcesso] = useState(true);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
const [carregandoPrompts, setCarregandoPrompts] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Todos");
  const [favorites, setFavorites] = useState<number[]>([]);
  const [recentPrompts, setRecentPrompts] = useState<number[]>([]);
  const [activePage, setActivePage] = useState("home");
  const [showFavorites, setShowFavorites] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [selectedAI, setSelectedAI] = useState("Todas");
const [selectedCategory, setSelectedCategory] = useState("Todas");

  // VERIFICA ACESSO
  useEffect(() => {
    async function verificarAcesso() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: acesso } = await supabase
        .from("user_access")
        .select("active")
        .eq("email", user.email)
        .maybeSingle();

      if (!acesso || acesso.active !== true) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      setVerificandoAcesso(false);
    }

    verificarAcesso();
  }, [router]);
useEffect(() => {
  async function carregarPrompts() {
    const { data, error } = await supabase
      .from("prompts")
      .select("id, title, description, content, category, active, image_url, video_url, media_type")
      .eq("active", true)
      .order("id", { ascending: true });

    if (error) {
      console.error("Erro ao carregar prompts:", error);
      setCarregandoPrompts(false);
      return;
    }

    const promptsFormatados: Prompt[] = (data || []).map((item) => ({
      id: item.id,
      title: item.title,
      description: item.description || "",
      category: item.category || "Outros",
      content: item.content,
      active: item.active,
      image_url: item.image_url || null,
      video_url: item.video_url || null,
      media_type: item.media_type || (item.video_url && item.image_url ? "both" : item.video_url ? "video" : "image"),

      // Compatibilidade com o layout atual
      image: item.image_url || "",
      type: item.category || "Prompt",
      platform: "NIVVO",
      ai: "Todas",
      prompt: item.content,
    }));

    setPrompts(promptsFormatados);
    setCarregandoPrompts(false);
  }

  carregarPrompts();
}, []);
  // OPÇÕES DE FILTRO
  const aiOptions = [
    "Todas",
    ...new Set(prompts.map((prompt) => prompt.ai)),
  ];

  const categoryOptions = [
    "Todas",
    ...new Set(prompts.map((prompt) => prompt.category)),
  ];

  // ADICIONAR AOS RECENTES
  const addRecent = (id: number) => {
    setRecentPrompts((prev) => {
      const updated = [
        id,
        ...prev.filter((item) => item !== id),
      ].slice(0, 12);

      localStorage.setItem(
        "recentPrompts",
        JSON.stringify(updated)
      );

      return updated;
    });
  };

  // CARREGAR FAVORITOS E RECENTES
  useEffect(() => {
    const savedFavorites = localStorage.getItem("favorites");

    if (savedFavorites) {
      setFavorites(JSON.parse(savedFavorites));
    }

    const savedRecentPrompts =
      localStorage.getItem("recentPrompts");

    if (savedRecentPrompts) {
      setRecentPrompts(JSON.parse(savedRecentPrompts));
    }
  }, []);

  // ROLAR ATÉ A LISTA DE FAVORITOS
  useEffect(() => {
    if (showFavorites) {
      setTimeout(() => {
        document
          .getElementById("lista-prompts")
          ?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
      }, 150);
    }
  }, [showFavorites]);

  // SÓ AGORA PODE HAVER O RETURN CONDICIONAL
  if (verificandoAcesso) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#07090d] text-white">
        Verificando seu acesso...
      </main>
    );
  }

  const filteredPrompts = prompts.filter((prompt) => {
  
const searchableText = (
  prompt.title +
  " " +
  prompt.description +
  " " +
  prompt.category +
  " " +
  prompt.platform +
  " " +
  prompt.ai +
  " " +
  prompt.content
)
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase();

const searchTerms = search
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .trim()
  .split(/\s+/)
  .filter(Boolean);

const matchesSearch =
  searchTerms.length === 0 ||
  searchTerms.some((term) => searchableText.includes(term));
console.log("BUSCA:", search);
console.log("TERMOS:", searchTerms);
console.log("TEXTO:", searchableText);
console.log("RESULTADO:", matchesSearch);


    const matchesFilter =
  filter === "Todos" ||
  (filter === "Vídeos" && !!prompt.video_url) ||
  (filter === "Imagens" && !!prompt.image_url);

const matchesAI =
  selectedAI === "Todas" || prompt.ai === selectedAI;

const matchesCategory =
  selectedCategory === "Todas" ||
  prompt.category === selectedCategory;
const matchesFavorites =
  !showFavorites || favorites.includes(prompt.id);

return (
  matchesSearch &&
  matchesFilter &&
  matchesAI &&
  matchesCategory &&
  matchesFavorites
);

});
function toggleFavorite(promptId: number) {
  setFavorites((current) => {
    const updated = current.includes(promptId)
      ? current.filter((id) => id !== promptId)
      : [...current, promptId];

    localStorage.setItem("favorites", JSON.stringify(updated));

    return updated;
  });
}


  async function copyPrompt(prompt: (typeof prompts)[number]) {
  try {
    await navigator.clipboard.writeText(prompt.prompt);

    addRecent(prompt.id);

    setCopiedId(prompt.id);

    setTimeout(() => {
      setCopiedId(null);
    }, 2000);

  } catch (error) {
    console.error("Erro ao copiar o prompt:", error);
  }
}





  return (
  <main className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(22,119,255,0.34),transparent_38%),radial-gradient(circle_at_85%_18%,rgba(0,200,255,0.13),transparent_28%),#070B1F] text-white">

<a
  href="https://wa.me/5582982150465?text=Ol%C3%A1!%20Preciso%20de%20ajuda%20com%20a%20Knights%20Lab."
  target="_blank"
  rel="noopener noreferrer"
  aria-label="Falar com o suporte pelo WhatsApp"
  className="fixed bottom-24 right-6 z-[100] flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-[#0d1016] shadow-2xl shadow-black/40 transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:border-sky-400/50 hover:shadow-sky-400/35"
>
  <img
    src="/logo.jpeg"
    alt="Suporte Knights Lab"
    className="h-full w-full object-cover"
  />
</a>

      {/* SIDEBAR */}

  <div className="flex min-h-screen">


    {/* SIDEBAR */}

<aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-[#1D4FA8] bg-[#070B1F] lg:flex lg:flex-col">

  <div className="border-b border-[#1D4FA8] px-5 py-6">

    <div className="flex items-center gap-3">

     <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl">
  <img
    src="/logo.jpeg"
    alt="KNIGHTS LAB"
    className="h-full w-full object-contain"
  />
</div>

      <div>

        <h1 className="text-sm font-bold tracking-[0.15em] text-white">
  KNIGHTS <span className="text-sky-300">LAB</span>
</h1>
        <p className="mt-1 text-[9px] font-medium uppercase tracking-[0.18em] text-slate-500">Biblioteca de prompts</p>

      </div>

    </div>

  </div>



{/* MENU */}


<nav className="flex-1 px-4 py-6">

  {/* INÍCIO — ATIVO */}

  <button
  onClick={() => {
  setActivePage("home");
  setShowFavorites(false);

  setTimeout(() => {
    document.getElementById("categorias")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, 100);
}}


  className={`mb-2 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all duration-200 ${
    !showFavorites
      ? "bg-blue-500/30 font-medium text-sky-300 shadow-lg shadow-sky-400/15"
      : "text-gray-500 hover:bg-white/5 hover:text-white"
  }`}
>
  <span className="text-base">⌂</span>
  Início
</button>




  {/* EXPLORAR */}

  <button
  onClick={() => {
  setActivePage("explorar");
  setShowFavorites(false);

  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
}}
  className="mb-2 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-500 transition-all duration-200 hover:bg-white/5 hover:text-white"
>
  <span className="text-base">⌕</span>
  Explorar
</button>



  {/* FAVORITOS */}

<button
  onClick={() => {
    setActivePage("home");
    setShowFavorites(true);
  }}
  className={`mb-2 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all duration-200 ${
    showFavorites
      ? "bg-blue-500/30 font-medium text-sky-300 shadow-lg shadow-sky-400/15"
      : "text-gray-500 hover:bg-white/5 hover:text-white"
  }`}
>
  <span className="text-base">
    {showFavorites ? "♥" : "♡"}
  </span>

  Favoritos
</button>



  {/* RECENTES */}

<button
  onClick={() => {
  setActivePage("recentes");
  setShowFavorites(false);

  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
}}

  className={`mb-2 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all duration-200 ${
    activePage === "recentes"
      ? "bg-blue-500/30 font-medium text-sky-300 shadow-lg shadow-sky-400/15"
      : "text-gray-500 hover:bg-white/5 hover:text-white"
  }`}
>
  <span className="text-base">◷</span>
  Recentes
</button>





</nav>

{/* SIDEBAR FOOTER */}


<div className="border-t border-white/10 p-4">
  <div className="flex items-center gap-3 rounded-xl px-3 py-2">
    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-xs font-semibold text-gray-300">
      N
    </div>


    <div>
      <p className="text-xs font-medium text-gray-300">
        KNIGHTS LAB
      </p>


      <p className="text-[10px] text-gray-600">
        Biblioteca de Prompts
      </p>
    </div>
  </div>
</div>

    </aside>


    <div className="min-w-0 flex-1">


      {/* TOP BAR */}

<header className="sticky top-0 z-40 border-b border-[#1D4FA8] bg-[#070B1F]/90 backdrop-blur-xl">
  <div className="flex items-center gap-4 px-4 py-3 md:px-6 lg:px-8">
    <div className="min-w-0 flex-1">
      <div className="flex max-w-2xl items-center rounded-xl border border-[#2456A6] bg-[#102B5C] px-4 transition focus-within:border-cyan-300 focus-within:shadow-lg focus-within:shadow-cyan-400/25">
        <span className="mr-3 text-slate-500">⌕</span>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por título, categoria ou conteúdo..."
          className="w-full bg-transparent py-3 text-sm text-white outline-none placeholder:text-slate-500"
        />
        {search && <button onClick={() => setSearch("")} className="ml-2 text-xs text-slate-500 hover:text-white">Limpar</button>}
      </div>
    </div>
    <div className="hidden rounded-full border border-sky-400/35 bg-blue-500/30 px-3 py-2 text-xs font-medium text-sky-200 sm:block">
      {prompts.length} prompts disponíveis
    </div>
  </div>
</header>
{/* PÁGINA RECENTES */}


{activePage === "recentes" && (
  <section className="mx-auto max-w-7xl px-6 pb-20 pt-16 lg:px-10 lg:pt-20">


    {/* TÍTULO */}

<div id="recentes" className="mb-10">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
        Sua atividade
      </p>


      <h2 className="mt-4 text-4xl font-bold tracking-tight text-white md:text-6xl">
        Prompts recentes
      </h2>


      <p className="mt-5 max-w-2xl text-base leading-7 text-gray-400">
        Aqui você encontrará os últimos prompts que copiou.
      </p>
    </div>




    {/* LISTA DE RECENTES */}


    {recentPrompts.length === 0 ? (


      /* NENHUM RECENTE */


      <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-10 text-center">


        <div className="text-4xl">
          ◷
        </div>


        <h3 className="mt-5 text-xl font-semibold text-white">
          Nenhum prompt recente
        </h3>


        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-gray-500">
          Os prompts que você copiar aparecerão aqui para facilitar
          seu acesso depois.
        </p>


        <button
          onClick={() => {
            setActivePage("home");
            setShowFavorites(false);
          }}
          className="mt-7 rounded-xl bg-blue-500 px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-cyan-400"
        >
          Explorar prompts →
        </button>


      </div>


    ) : (


      /* CARDS DOS RECENTES */


      <div
  id="lista-prompts"
  className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3"
>



        {recentPrompts.map((id) => {


          const prompt = prompts.find(
            (item) => item.id === id
          );


          if (!prompt) return null;


          return (
  <article
    key={prompt.id}
    className="group relative overflow-hidden rounded-2xl border border-[#2868D7] bg-[#102B5C] shadow-lg shadow-black/20 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-300/80 hover:shadow-2xl hover:shadow-cyan-400/20"
  >
    <div className="relative aspect-[4/5] w-full overflow-hidden bg-gradient-to-br from-blue-900/40 via-[#15346B] to-[#102B5C]">

      {prompt.video_url ? (
        <video
          src={prompt.video_url}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
        />
      ) : prompt.image_url ? (
        <img
          src={prompt.image_url}
          alt={prompt.title}
          className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-900 via-[#0E1C35] to-black">
          <span className="text-4xl font-bold text-sky-300">
            {prompt.title.charAt(0).toUpperCase()}
          </span>
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />

      <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1.5">
        <span className="rounded-lg border border-sky-400/35 bg-black/70 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300 backdrop-blur">
          {prompt.type}
        </span>

        <span className="rounded-lg border border-white/10 bg-black/70 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/80 backdrop-blur">
          {prompt.media_type === "both"
            ? "🎥 Vídeo + 🖼️ Imagem"
            : prompt.media_type === "video"
            ? "🎥 Vídeo"
            : "🖼️ Imagem"}
        </span>
      </div>

      <button
        onClick={() => toggleFavorite(prompt.id)}
        className={`absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border text-lg backdrop-blur transition-all duration-200 ${
          favorites.includes(prompt.id)
            ? "scale-110 border-red-500/50 bg-red-500/20 text-red-400"
            : "border-white/10 bg-black/60 text-white hover:scale-105 hover:border-red-500/40 hover:text-red-400"
        }`}
      >
        {favorites.includes(prompt.id) ? "♥" : "♡"}
      </button>

      <div className="absolute inset-x-0 bottom-0 z-10 p-4 pt-24">

        <h4 className="line-clamp-2 text-xs font-semibold leading-4 tracking-tight text-white drop-shadow-lg sm:text-sm sm:leading-5 md:text-base md:leading-6">
          {prompt.title}
        </h4>

        <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-gray-300 drop-shadow-lg sm:mt-2 sm:line-clamp-3 sm:text-xs sm:leading-5 md:text-sm md:leading-6">
          {prompt.description}
        </p>

        <div className="mt-4 flex items-center justify-end">

          <button
            onClick={() => copyPrompt(prompt)}
            className={`rounded-lg border border-white/10 px-2.5 py-2 text-[10px] font-semibold text-white shadow-lg backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-xs ${
              copiedId === prompt.id
                ? "bg-green-500/75 shadow-green-500/20"
                : "bg-blue-600 shadow-sky-400/35 hover:bg-cyan-300 hover:shadow-sky-400/30"
            }`}
          >
            {copiedId === prompt.id
              ? "✓ Copiado!"
              : "Copiar novamente"}
          </button>

        </div>
      </div>
    </div>
  </article>
);
        })}
      </div>
    )}
  </section>
)}

{activePage === "hub-boss" && (
  <>
    <section
  id="hub-boss"
  className="mx-auto max-w-7xl px-6 pb-20 pt-16 lg:px-10 lg:pt-20"
>


  {/* HERO HUB BOSS */}

  <div className="overflow-hidden rounded-3xl border border-sky-400/35 bg-gradient-to-br from-blue-900/20 via-white/[0.02] to-transparent shadow-2xl shadow-black/30">

    <div className="px-6 py-12 md:px-12 md:py-16">

      {/* BADGE */}

      <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/35 bg-blue-500/30 px-4 py-2 text-xs font-semibold text-sky-300">
        🔥 HUB BOSS • IA'S ILIMITADAS
      </div>


      {/* TÍTULO */}

      <h2 className="mt-7 max-w-5xl text-4xl font-bold leading-tight tracking-tight text-white md:text-6xl lg:text-7xl">
        Suas ferramentas de IA.

        <span className="block text-cyan-300">
          Sempre ao seu alcance.
        </span>
      </h2>


      {/* DESCRIÇÃO */}

      <p className="mt-7 max-w-2xl text-base leading-7 text-gray-400 md:text-lg">
        Tenha acesso a diversas ferramentas de inteligência artificial,
        criação, design e conteúdo através de um único painel.
      </p>


      {/* ACESSO EM QUALQUER DISPOSITIVO */}

      <div className="mt-8 flex flex-wrap gap-3">

        <span className="rounded-xl border border-sky-400/50 bg-blue-500/30 px-4 py-3 text-xs font-semibold text-sky-300">
          📱 Use também pelo celular
        </span>

        <span className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs font-medium text-gray-300">
          💻 Computador
        </span>

        <span className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs font-medium text-gray-300">
          ⚡ Acesso prático
        </span>

      </div>


      {/* BOTÕES */}

      <div className="mt-10 flex flex-wrap gap-4">

        <a
          href="https://pay.ferramentasboss.com.br/87d8dh?utm_source=prompts-nivvo"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-6 py-4 text-sm font-semibold text-white shadow-xl shadow-sky-400/35 transition-all duration-300 hover:-translate-y-1 hover:bg-cyan-400 hover:shadow-sky-400/30"
        >
          🔥 Quero participar
          <span>→</span>
        </a>

        <button
          onClick={() =>
            document
              .getElementById("ferramentas-hub")
              ?.scrollIntoView({ behavior: "smooth" })
          }
          className="rounded-xl border border-white/10 bg-white/[0.03] px-6 py-4 text-sm font-semibold text-gray-300 transition-all duration-300 hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
        >
          Ver ferramentas ↓
        </button>

      </div>

    </div>


    {/* DESTAQUES */}

    <div className="grid border-t border-white/10 md:grid-cols-4">

      <div className="border-b border-white/10 px-6 py-6 md:border-b-0 md:border-r md:px-8">

        <p className="text-2xl">📱</p>

        <h3 className="mt-3 font-semibold text-white">
          Use no celular
        </h3>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Tenha a praticidade de acessar suas ferramentas também pelo celular.
        </p>

      </div>


      <div className="border-b border-white/10 px-6 py-6 md:border-b-0 md:border-r md:px-8">

        <p className="text-2xl">💻</p>

        <h3 className="mt-3 font-semibold text-white">
          Use no computador
        </h3>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Aproveite a experiência completa através do painel.
        </p>

      </div>


      <div className="border-b border-white/10 px-6 py-6 md:border-b-0 md:border-r md:px-8">

        <p className="text-2xl">🔐</p>

        <h3 className="mt-3 font-semibold text-white">
          Login individual
        </h3>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Tenha seu próprio acesso para entrar na plataforma.
        </p>

      </div>


      <div className="px-6 py-6 md:px-8">

        <p className="text-2xl">🔄</p>

        <h3 className="mt-3 font-semibold text-white">
          Sempre atualizado
        </h3>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Novas ferramentas e recursos podem ser adicionados ao painel.
        </p>

      </div>

    </div>

  </div>

</section>

  {/* FERRAMENTAS DISPONÍVEIS */}

  <section
    id="ferramentas-hub"
    className="mx-auto max-w-7xl px-6 pb-20 lg:px-10"
  >
    <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 shadow-2xl shadow-black/20 md:p-10">

      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
          Ferramentas disponíveis
        </p>

        <h2 className="mt-4 text-3xl font-bold tracking-tight text-white md:text-5xl">
          Tudo o que você precisa.
          <span className="block text-gray-500">
            Em um único lugar.
          </span>
        </h2>

        <p className="mt-5 text-sm leading-7 text-gray-400 md:text-base">
          Explore algumas das principais ferramentas disponíveis para criação,
          inteligência artificial, imagens, vídeos e conteúdo.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

        {[
          ["💬", "ChatGPT", "IA para ideias, textos e produtividade."],
          ["✨", "Gemini", "Recursos avançados de inteligência artificial."],
          ["⚡", "Grok", "Assistência com IA para diversas tarefas."],
          ["🎥", "Veo3", "Criação de vídeos com inteligência artificial."],
          ["🎨", "Midjourney", "Criação de imagens com IA."],
          ["🖼️", "Leonardo IA", "Ferramentas para criação visual."],
          ["🎬", "Runway", "Criação e edição de vídeos."],
          ["🎵", "Suno", "Criação de músicas com inteligência artificial."],
        ].map(([icon, name, description]) => (
          <div
            key={name}
            className="rounded-2xl border border-white/10 bg-[#0d1016] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-sky-400/40 hover:shadow-lg hover:shadow-sky-400/15"
          >
            <div className="text-2xl">{icon}</div>

            <h3 className="mt-4 font-semibold text-white">
              {name}
            </h3>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              {description}
            </p>
          </div>
        ))}

      </div>

      <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-2xl border border-sky-400/35 bg-blue-500/[0.12] p-6 md:flex-row md:items-center">

        <div>
          <h3 className="font-semibold text-white">
            E muito mais ferramentas.
          </h3>

          <p className="mt-2 text-sm text-gray-400">
            Explore os recursos disponíveis dentro do Hub Boss.
          </p>
        </div>

        <a
          href="https://pay.ferramentasboss.com.br/87d8dh?utm_source=prompts-nivvo"
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white transition-all duration-300 hover:bg-cyan-400"
        >
          🔥 Quero participar →
        </a>

      </div>

    </div>
  </section>
{/* COMO FUNCIONA */}

<section className="mx-auto max-w-7xl px-6 pb-20 lg:px-10">

  <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 shadow-2xl shadow-black/20 md:p-10">

    {/* TÍTULO */}

    <div className="max-w-2xl">

      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
        Como funciona
      </p>

      <h2 className="mt-4 text-3xl font-bold tracking-tight text-white md:text-5xl">
        Simples. Rápido.
        <span className="block text-gray-500">
          Tudo organizado para você.
        </span>
      </h2>

      <p className="mt-5 text-sm leading-7 text-gray-400 md:text-base">
        Entre para o Hub Boss, receba suas informações de acesso e comece
        a explorar o melhor painel deferramentas do mercado.
      </p>

    </div>


    {/* PASSOS */}

    <div className="mt-12 grid gap-6 md:grid-cols-3">


      {/* PASSO 1 */}

      <div className="relative rounded-2xl border border-white/10 bg-[#0d1016] p-6">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/30 text-sm font-bold text-sky-300">
          01
        </div>

        <div className="mt-6 text-3xl">
          🔥
        </div>

        <h3 className="mt-4 text-lg font-semibold text-white">
          Entre para o Hub
        </h3>

        <p className="mt-3 text-sm leading-6 text-gray-500">
          Clique no botão de quero participar e siga para o site oficial
          do Hub Boss.
        </p>

      </div>


      {/* PASSO 2 */}

      <div className="relative rounded-2xl border border-white/10 bg-[#0d1016] p-6">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/30 text-sm font-bold text-sky-300">
          02
        </div>

        <div className="mt-6 text-3xl">
          🔐
        </div>

        <h3 className="mt-4 text-lg font-semibold text-white">
          Receba seu acesso
        </h3>

        <p className="mt-3 text-sm leading-6 text-gray-500">
          Após a confirmação, você recebe as informações necessárias
          para acessar a plataforma direto no e-mail.
        </p>

      </div>


      {/* PASSO 3 */}

      <div className="relative rounded-2xl border border-white/10 bg-[#0d1016] p-6">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/30 text-sm font-bold text-sky-300">
          03
        </div>

        <div className="mt-6 text-3xl">
          🚀
        </div>

        <h3 className="mt-4 text-lg font-semibold text-white">
          Explore as ferramentas
        </h3>

        <p className="mt-3 text-sm leading-6 text-gray-500">
          Entre no painel e explore as melhores ferramentas disponíveis de
          inteligência artificial, criação e produtividade.
        </p>

      </div>


    </div>


    {/* CTA */}

    <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-2xl border border-sky-400/35 bg-blue-500/[0.12] p-6 md:flex-row md:items-center">

      <div>

        <h3 className="text-lg font-semibold text-white">
          Pronto para começar?
        </h3>

        <p className="mt-2 text-sm text-gray-400">
          Entre para o Hub Boss e confira todas as informações.
        </p>

      </div>


      <a
        href="https://pay.ferramentasboss.com.br/87d8dh?utm_source=prompts-nivvo"
        target="_blank"
        rel="noopener noreferrer"
        className="shrink-0 rounded-xl bg-blue-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-sky-400/35 transition-all duration-300 hover:-translate-y-1 hover:bg-cyan-400"
      >
        🔥 Quero participar →
      </a>

    </div>

  </div>

</section>
{/* BENEFÍCIOS */}

<section className="mx-auto max-w-7xl px-6 pb-20 lg:px-10">

  <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 shadow-2xl shadow-black/20 md:p-10">

    {/* TÍTULO */}

    <div className="max-w-2xl">

      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
        Benefícios
      </p>

      <h2 className="mt-4 text-3xl font-bold tracking-tight text-white md:text-5xl">
        Mais praticidade.
        <span className="block text-gray-500">
          Mais possibilidades.
        </span>
      </h2>

      <p className="mt-5 text-sm leading-7 text-gray-400 md:text-base">
        Tenha uma experiência organizada para acessar ferramentas e recursos
        em um único lugar.
      </p>

    </div>


    {/* CARDS */}

    <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">


      {/* BENEFÍCIO 1 */}

      <div className="rounded-2xl border border-white/10 bg-[#0d1016] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-sky-400/40 hover:shadow-lg hover:shadow-sky-400/15">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/30 text-2xl">
          ⚡
        </div>

        <h3 className="mt-5 text-lg font-semibold text-white">
          Acesso rápido
        </h3>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Tenha acesso às informações necessárias para começar a utilizar a plataforma.
        </p>

      </div>


      {/* BENEFÍCIO 2 */}

      <div className="rounded-2xl border border-white/10 bg-[#0d1016] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-sky-400/40 hover:shadow-lg hover:shadow-sky-400/15">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/30 text-2xl">
          🔐
        </div>

        <h3 className="mt-5 text-lg font-semibold text-white">
          Login individual
        </h3>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Tenha seu próprio acesso para entrar e utilizar o painel.
        </p>

      </div>


      {/* BENEFÍCIO 3 */}

      <div className="rounded-2xl border border-white/10 bg-[#0d1016] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-sky-400/40 hover:shadow-lg hover:shadow-sky-400/15">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/30 text-2xl">
          📱
        </div>

        <h3 className="mt-5 text-lg font-semibold text-white">
          Use no celular
        </h3>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Tenha a praticidade de acessar suas ferramentas também pelo celular.
        </p>

      </div>


      {/* BENEFÍCIO 4 */}

      <div className="rounded-2xl border border-white/10 bg-[#0d1016] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-sky-400/40 hover:shadow-lg hover:shadow-sky-400/15">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/30 text-2xl">
          💻
        </div>

        <h3 className="mt-5 text-lg font-semibold text-white">
          Use no computador
        </h3>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Aproveite uma experiência completa através do painel.
        </p>

      </div>


      {/* BENEFÍCIO 5 */}

      <div className="rounded-2xl border border-white/10 bg-[#0d1016] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-sky-400/40 hover:shadow-lg hover:shadow-sky-400/15">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/30 text-2xl">
          🔄
        </div>

        <h3 className="mt-5 text-lg font-semibold text-white">
          Sempre atualizado
        </h3>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Novas ferramentas e recursos podem ser adicionados à plataforma.
        </p>

      </div>


      {/* BENEFÍCIO 6 */}

      <div className="rounded-2xl border border-white/10 bg-[#0d1016] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-sky-400/40 hover:shadow-lg hover:shadow-sky-400/15">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/30 text-2xl">
          🛟
        </div>

        <h3 className="mt-5 text-lg font-semibold text-white">
          Suporte
        </h3>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Conte com suporte para tirar dúvidas e receber orientações quando precisar.
        </p>

      </div>

    </div>

  </div>

</section>
{/* PLANOS */}

{/* PLANOS */}

<section
  id="planos-hub"
  className="mx-auto max-w-7xl px-6 pb-20 lg:px-10"
>


  <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 shadow-2xl shadow-black/20 md:p-10">

    {/* TÍTULO */}

    <div className="max-w-2xl">

      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
        Planos
      </p>

      <h2 className="mt-4 text-3xl font-bold tracking-tight text-white md:text-5xl">
        Escolha o plano ideal
        <span className="block text-gray-500">
          para você.
        </span>
      </h2>

      <p className="mt-5 text-sm leading-7 text-gray-400 md:text-base">
        Escolha a opção que mais combina com você e tenha acesso ao Hub Boss.
      </p>

    </div>


    {/* CARDS DOS PLANOS */}

    <div className="mt-12 grid gap-6 lg:grid-cols-2">


      {/* PLANO MENSAL */}

      <div className="rounded-3xl border border-white/10 bg-[#0d1016] p-7 md:p-8">

        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
          Plano mensal
        </p>

        <h3 className="mt-4 text-2xl font-bold text-white">
          Mensal
        </h3>

        <p className="mt-4 text-sm leading-6 text-gray-500">
          Tenha acesso ao Hub Boss com renovação mensal.
        </p>


        {/* PREÇO */}

        <div className="mt-8">

          <span className="text-4xl font-bold text-white">
            R$ 87
          </span>

          <span className="ml-2 text-sm text-gray-500">
            / mês
          </span>

        </div>


        {/* BENEFÍCIOS */}

        <div className="mt-8 space-y-4 text-sm text-gray-400">

          <div className="flex items-center gap-3">
            <span className="text-cyan-300">✓</span>
            Acesso às ferramentas disponíveis
          </div>

          <div className="flex items-center gap-3">
            <span className="text-cyan-300">✓</span>
            Login individual
          </div>

          <div className="flex items-center gap-3">
            <span className="text-cyan-300">✓</span>
            Acesso pelo celular e computador
          </div>

          <div className="flex items-center gap-3">
            <span className="text-cyan-300">✓</span>
            Suporte e atualizações
          </div>

        </div>


        {/* BOTÃO */}

        <a
          href="https://pay.ferramentasboss.com.br/5nvb2v?utm_source=site-prompts"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-10 flex w-full items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] px-6 py-4 text-sm font-semibold text-white transition-all duration-300 hover:border-sky-400/50 hover:bg-cyan-400/10"
        >
          Escolher plano mensal →
        </a>

      </div>



      {/* PLANO ANUAL */}

      <div className="relative overflow-hidden rounded-3xl border border-sky-400/40 bg-gradient-to-br from-blue-500/10 via-[#0d1016] to-[#0d1016] p-7 shadow-xl shadow-sky-400/35 md:p-8">


        {/* BADGE */}

        <div className="absolute right-5 top-5 rounded-full bg-blue-500 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
          Mais vantajoso 🔥
        </div>


        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-300">
          Plano anual
        </p>

        <h3 className="mt-4 text-2xl font-bold text-white">
          Anual
        </h3>

        <p className="mt-4 text-sm leading-6 text-gray-400">
          Mais economia para aproveitar o Hub Boss durante todo o ano.
        </p>


        {/* PREÇO */}

        <div className="mt-8">

          <div>
            <span className="text-4xl font-bold text-white">
              12x R$ 70,93
            </span>
          </div>

          <p className="mt-2 text-sm text-gray-500">
            ou R$ 697 à vista
          </p>

        </div>


        {/* BENEFÍCIOS */}

        <div className="mt-8 space-y-4 text-sm text-gray-300">

          <div className="flex items-center gap-3">
            <span className="text-sky-300">✓</span>
            Acesso às ferramentas disponíveis
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sky-300">✓</span>
            Login individual
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sky-300">✓</span>
            Acesso pelo celular e computador
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sky-300">✓</span>
            Economia no plano anual
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sky-300">✓</span>
            Suporte e atualizações
          </div>

        </div>


        {/* BOTÃO */}

        <a
          href="https://pay.ferramentasboss.com.br/sskkac?utm_source=site-prompts-anual"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-10 flex w-full items-center justify-center rounded-xl bg-blue-500 px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-sky-400/35 transition-all duration-300 hover:-translate-y-1 hover:bg-cyan-400"
        >
          🔥 Escolher plano anual
        </a>

      </div>

    </div>

  </div>

</section>
{/* FAQ */}

<section className="mx-auto max-w-7xl px-6 pb-20 lg:px-10">

  <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 shadow-2xl shadow-black/20 md:p-10">

    {/* TÍTULO */}

    <div className="max-w-2xl">

      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
        Perguntas frequentes
      </p>

      <h2 className="mt-4 text-3xl font-bold tracking-tight text-white md:text-5xl">
        Ficou com alguma dúvida?
        <span className="block text-gray-500">
          A gente responde.
        </span>
      </h2>

      <p className="mt-5 text-sm leading-7 text-gray-400 md:text-base">
        Confira algumas das dúvidas mais comuns sobre o Hub Boss.
      </p>

    </div>


    {/* PERGUNTAS */}

    <div className="mt-10 space-y-3">


      {/* PERGUNTA 1 */}

      <details className="group rounded-2xl border border-white/10 bg-[#0d1016] p-5 transition-all duration-300 hover:border-sky-400/50">

        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-white">

          Funciona no celular?

          <span className="text-xl text-sky-300 transition-transform duration-300 group-open:rotate-45">
            +
          </span>

        </summary>

        <p className="mt-4 max-w-3xl text-sm leading-7 text-gray-500">
          Sim. Você pode acessar a plataforma também pelo celular,
          trazendo mais praticidade para utilizar os recursos onde estiver.
        </p>

      </details>


      {/* PERGUNTA 2 */}

      <details className="group rounded-2xl border border-white/10 bg-[#0d1016] p-5 transition-all duration-300 hover:border-sky-400/50">

        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-white">

          Posso usar no computador?

          <span className="text-xl text-sky-300 transition-transform duration-300 group-open:rotate-45">
            +
          </span>

        </summary>

        <p className="mt-4 max-w-3xl text-sm leading-7 text-gray-500">
          Sim. O Hub Boss também pode ser acessado pelo computador,
          permitindo uma experiência completa através do painel.
        </p>

      </details>


      {/* PERGUNTA 3 */}

      <details className="group rounded-2xl border border-white/10 bg-[#0d1016] p-5 transition-all duration-300 hover:border-sky-400/50">

        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-white">

          Como recebo meu acesso?

          <span className="text-xl text-sky-300 transition-transform duration-300 group-open:rotate-45">
            +
          </span>

        </summary>

        <p className="mt-4 max-w-3xl text-sm leading-7 text-gray-500">
          Após a confirmação da sua participação, você recebe as informações
          necessárias para acessar a plataforma.
        </p>

      </details>


      {/* PERGUNTA 4 */}

      <details className="group rounded-2xl border border-white/10 bg-[#0d1016] p-5 transition-all duration-300 hover:border-sky-400/50">

        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-white">

          As ferramentas podem receber atualizações?

          <span className="text-xl text-sky-300 transition-transform duration-300 group-open:rotate-45">
            +
          </span>

        </summary>

        <p className="mt-4 max-w-3xl text-sm leading-7 text-gray-500">
          Sim. Novas ferramentas e recursos podem ser adicionados e atualizados
          ao longo do tempo dentro da plataforma.
        </p>

      </details>


      {/* PERGUNTA 5 */}

      <details className="group rounded-2xl border border-white/10 bg-[#0d1016] p-5 transition-all duration-300 hover:border-sky-400/50">

        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-white">

          Meu acesso é individual?

          <span className="text-xl text-sky-300 transition-transform duration-300 group-open:rotate-45">
            +
          </span>

        </summary>

        <p className="mt-4 max-w-3xl text-sm leading-7 text-gray-500">
          Sim. Cada participante possui suas próprias informações de acesso
          para utilizar a plataforma.
        </p>

      </details>


      {/* PERGUNTA 6 */}

      <details className="group rounded-2xl border border-white/10 bg-[#0d1016] p-5 transition-all duration-300 hover:border-sky-400/50">

        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-white">

          Ainda tenho dúvidas. Como posso pedir ajuda?

          <span className="text-xl text-sky-300 transition-transform duration-300 group-open:rotate-45">
            +
          </span>

        </summary>

        <p className="mt-4 max-w-3xl text-sm leading-7 text-gray-500">
          Caso tenha alguma dúvida, você poderá entrar em contato com o suporte
          para receber orientações e informações.
        </p>

      </details>

    </div>


    {/* CTA FINAL */}

    <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-2xl border border-sky-400/35 bg-blue-500/[0.12] p-6 md:flex-row md:items-center">

      <div>

        <h3 className="text-lg font-semibold text-white">
          Pronto para conhecer o Hub Boss?
        </h3>

        <p className="mt-2 text-sm text-gray-400">
          Escolha o plano ideal para você e comece agora.
        </p>

      </div>

      <button
  onClick={() =>
    document
      .getElementById("planos-hub")
      ?.scrollIntoView({ behavior: "smooth" })
  }
  className="shrink-0 rounded-xl bg-blue-500 px-6 py-3.5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-cyan-400"
>
  Ver planos ↑
</button>


    </div>

  </div>

</section>
{/* FOOTER */}

<footer className="mx-auto max-w-7xl px-6 pb-10 lg:px-10">

  <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#0d1016]">

    {/* PARTE SUPERIOR */}

    <div className="grid gap-10 px-6 py-10 md:grid-cols-2 md:px-10 lg:grid-cols-4">

      {/* MARCA */}

      <div className="lg:col-span-2">

        <div className="flex items-center gap-3">

          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-lg font-bold text-white shadow-lg shadow-sky-400/35">
            N
          </div>

          <div>
            <h3 className="text-sm font-bold tracking-[0.15em] text-white">
              PROMPTS
            </h3>

            <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.25em] text-cyan-300">
              KNIGHTS LAB
            </p>
          </div>

        </div>


        <p className="mt-6 max-w-md text-sm leading-7 text-gray-500">
          Sua biblioteca criativa e seu espaço para explorar ferramentas de
          inteligência artificial, criação, produtividade e muito mais.
        </p>


        {/* BOTÃO */}

        <button
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: "smooth",
            })
          }
          className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-sky-300 transition-colors hover:text-sky-200"
        >
          ↑ Voltar ao topo
        </button>

      </div>


      {/* NAVEGAÇÃO */}

      <div>

        <h4 className="text-sm font-semibold text-white">
          Navegação
        </h4>

        <div className="mt-5 flex flex-col gap-3">

          <button
            onClick={() =>
              document
                .getElementById("ferramentas-hub")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            className="w-fit text-left text-sm text-gray-500 transition-colors hover:text-white"
          >
            Ferramentas
          </button>

          <button
            onClick={() =>
              document
                .getElementById("planos-hub")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            className="w-fit text-left text-sm text-gray-500 transition-colors hover:text-white"
          >
            Planos
          </button>

          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="w-fit text-left text-sm text-gray-500 transition-colors hover:text-white"
          >
            Como funciona
          </button>

        </div>

      </div>


      {/* HUB BOSS */}

      <div>

        <h4 className="text-sm font-semibold text-white">
          Hub Boss
        </h4>

        <div className="mt-5 space-y-3 text-sm text-gray-500">

          <p>
            📱 Acesso pelo celular
          </p>

          <p>
            💻 Acesso pelo computador
          </p>

          <p>
            🔐 Login individual
          </p>

          <p>
            🔄 Recursos atualizados
          </p>

        </div>

      </div>

    </div>


    {/* LINHA INFERIOR */}

    <div className="flex flex-col gap-4 border-t border-white/10 px-6 py-6 text-xs text-gray-600 md:flex-row md:items-center md:justify-between md:px-10">

      <p>
        © 2026 KNIGHTS LAB. Todos os direitos reservados.
      </p>

      <div className="flex items-center gap-5">

        <span>
          Hub Boss • IA's Ilimitadas
        </span>

        <span className="hidden h-1 w-1 rounded-full bg-gray-700 md:block" />

        <span>
          Feito para criadores
        </span>

      </div>

    </div>

  </div>

</footer>

  </>
)}


      {/* CONTEÚDO PRINCIPAL — ESCONDIDO NO HUB BOSS */}

{(activePage === "home" || activePage === "explorar") && (
  <>
    {/* HERO */}

    <section
      id="biblioteca"
      className="mx-auto max-w-[1700px] px-4 pb-7 pt-8 md:px-6 lg:px-8 lg:pt-10"
    >
      <div className="flex flex-col gap-5 rounded-2xl border border-[#1D4FA8] bg-[radial-gradient(circle_at_80%_0%,rgba(22,119,255,0.32),transparent_38%),#0B2050] p-5 md:flex-row md:items-end md:justify-between md:p-7">
        <div>
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-sky-300">KNIGHTS LAB / PROMPTS</p>
          <h2 className="text-3xl font-bold tracking-tight text-white md:text-4xl">Sua biblioteca de <span className="text-sky-300">prompts</span></h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Encontre referências, copie prompts e organize suas criações em um só lugar.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-lg border border-[#2456A6] bg-[#0B2050] px-3 py-2.5 text-xs font-medium text-slate-300 outline-none focus:border-sky-400"
          >
            <option value="Todos">Todos os formatos</option>
            <option value="Vídeos">Vídeos</option>
            <option value="Imagens">Imagens</option>
          </select>
          <button
            onClick={() => { setSearch(""); setFilter("Todos"); setSelectedAI("Todas"); setSelectedCategory("Todas"); setShowFavorites(false); }}
            className="rounded-lg border border-[#2456A6] px-3 py-2.5 text-xs text-slate-400 transition hover:border-sky-400/50 hover:text-sky-200"
          >
            Limpar filtros
          </button>
        </div>
      </div>
    </section>

    {/* DESTAQUES DA BIBLIOTECA */}
    <section className="mx-auto max-w-[1700px] px-4 pb-8 md:px-6 lg:px-8">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white">Explore em destaque</h3>
          <p className="mt-1 text-xs text-slate-500">Acesso rápido a alguns prompts da biblioteca</p>
        </div>
        <span className="text-[10px] font-medium uppercase tracking-wider text-sky-300">KNIGHTS LAB</span>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {prompts.slice(0, 10).map((prompt) => (
          <button
            key={`featured-${prompt.id}`}
            onClick={() => { setSearch(prompt.title); setShowFavorites(false); }}
            className="group relative h-32 w-28 shrink-0 overflow-hidden rounded-xl border border-[#2868D7] bg-[#122B59] text-left transition hover:-translate-y-1 hover:border-sky-400/70 sm:h-36 sm:w-32"
          >
            {prompt.image_url ? <img src={prompt.image_url} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : prompt.video_url ? <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-blue-900 to-slate-900 text-2xl text-sky-200">▶</div> : <div className="absolute inset-0 bg-gradient-to-br from-blue-900 to-slate-900" />}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />
            <span className="absolute inset-x-2 bottom-2 line-clamp-2 text-[10px] font-semibold leading-4 text-white">{prompt.title}</span>
          </button>
        ))}
      </div>
    </section>

    {/* CATEGORIES */}

    <section
      id="categorias"
      className="mx-auto max-w-[1700px] px-4 pb-7 md:px-6 lg:px-8"
    >

      <div className="mb-3 flex items-center gap-3">

        <div className="h-px w-8 bg-blue-500/50" />

        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
          Categorias
        </p>

      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">

  {categoryOptions.map((category) => {
    const categoryCount =
      category === "Todas"
        ? prompts.length
        : prompts.filter(
            (prompt) => prompt.category === category
          ).length;

    const selecionada = selectedCategory === category;

    return (
      <button
        key={category}
        onClick={() => setSelectedCategory(category)}
        aria-pressed={selecionada}
        className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all duration-300 ${
          selecionada
            ? "border-sky-400/60 bg-blue-500/25 text-sky-300 shadow-lg shadow-sky-400/35"
            : "border-white/10 bg-white/[0.02] text-gray-400 hover:-translate-y-0.5 hover:border-sky-400/40 hover:bg-cyan-400/10 hover:text-sky-300"
        }`}
      >
        <span>
          {category === "Todas" ? "Todas as categorias" : category}
        </span>

        <span
          className={`rounded-lg px-2 py-1 text-[10px] font-semibold ${
            selecionada
              ? "bg-blue-500/30 text-sky-200"
              : "bg-white/5 text-gray-500"
          }`}
        >
          {categoryCount}
        </span>
      </button>
    );
  })}

</div>
<button
  onClick={() => {
    setSearch("");
    setFilter("Todos");
    setSelectedAI("Todas");
    setSelectedCategory("Todas");
    setShowFavorites(false);
  }}
  className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-2.5 text-xs font-medium text-gray-400 transition-all duration-300 hover:border-sky-400/40 hover:bg-cyan-400/10 hover:text-sky-300"
>
  Limpar filtros
</button>
    </section>
  </>
)}
{activePage !== "recentes" && activePage !== "hub-boss" && (
  <section className="mx-auto max-w-[1700px] px-4 pb-24 pt-5 md:px-6 lg:px-8">

  <div className="mb-5 flex items-end justify-between border-b border-[#1D4FA8] pb-4">

    <div>

      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
        Biblioteca
      </p>

      <h3 className="text-2xl font-semibold tracking-tight md:text-3xl">
        {showFavorites ? "Seus favoritos" : "Todos os prompts"}
      </h3>

      <p className="mt-2 text-sm text-gray-500">
        {filteredPrompts.length} prompts encontrados
      </p>

    </div>

    <div className="hidden rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2 text-xs text-gray-400 sm:block">
     KNIGHTS LAB
    </div>

  </div>


        {/* GRID */}

{filteredPrompts.length > 0 ? (

  <div
  id="lista-prompts"
  className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3 2xl:grid-cols-4 min-[1700px]:grid-cols-5"
>


    {filteredPrompts.map((prompt, index) => (

      <article
        key={prompt.id}
        className="group relative overflow-hidden rounded-2xl border border-white/10 bg-transparent shadow-lg shadow-black/20 transition-all duration-300 hover:-translate-y-1.5 hover:border-sky-400/50 hover:shadow-2xl hover:shadow-sky-400/35"
      >
        {/* MÍDIA 9:16 + CONTEÚDO PRESO AO CARD */}

        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-blue-900/40 via-[#10131a] to-[#07090d] md:aspect-[9/16]">

          {prompt.video_url ? (
            <LazyVideo
  src={prompt.video_url}
  className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
/>
          ) : prompt.image_url ? (
            <img
              src={prompt.image_url}
              alt={prompt.title}
              className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="absolute inset-0 flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-900 via-[#0E1C35] to-black">
              <span className="text-4xl font-bold text-sky-300">
                {prompt.title.charAt(0).toUpperCase()}
              </span>
            </div>
          )}

          {/* Gradiente permanente para leitura do conteúdo */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />

          {/* TIPO — fica SOMENTE em cima */}
          <div className="absolute left-3 top-3 z-20 flex items-center gap-2">
            <span className="rounded-lg border border-sky-400/35 bg-black/70 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300 backdrop-blur">
              {prompt.type}
            </span>
            <span className="rounded-lg border border-white/10 bg-black/70 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/80 backdrop-blur">
              {prompt.media_type === "both" ? "🎥 Vídeo + 🖼️ Imagem" : prompt.media_type === "video" ? "🎥 Vídeo" : "🖼️ Imagem"}
            </span>
          </div>

          {/* FAVORITO — fica SOMENTE em cima */}
          <button
            onClick={() => toggleFavorite(prompt.id)}
            className={`absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border text-lg backdrop-blur transition-all duration-200 ${
              favorites.includes(prompt.id)
                ? "scale-110 border-red-500/50 bg-red-500/20 text-red-400"
                : "border-white/10 bg-black/60 text-white hover:scale-105 hover:border-red-500/40 hover:text-red-400"
            }`}
          >
            {favorites.includes(prompt.id) ? "♥" : "♡"}
          </button>

          {/* CONTEÚDO — FIXO DENTRO DO PRÓPRIO CARD */}
          <div className="absolute inset-x-0 bottom-0 z-10 p-2.5 pt-16 sm:p-4 sm:pt-20 md:p-5 md:pt-28">

            {/* NOME DO PROMPT */}
            <h4 className="line-clamp-2 text-xs font-semibold leading-4 tracking-tight text-white drop-shadow-lg sm:text-sm sm:leading-5 md:text-base md:leading-6">
              {prompt.title}
            </h4>

            {/* DESCRIÇÃO */}
            <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-gray-300 drop-shadow-lg sm:mt-2 sm:line-clamp-3 sm:text-xs sm:leading-5 md:text-sm md:leading-6">
              {prompt.description}
            </p>

            {/* RODAPÉ */}
            <div className="mt-2 flex items-center justify-between sm:mt-3">

              <span className="text-xs font-medium text-white/70 drop-shadow-lg">
                {index + 1}
              </span>

              <button
                onClick={() => copyPrompt(prompt)}
                className={`rounded-lg border border-white/10 px-2.5 py-2 text-[10px] font-semibold text-white shadow-lg backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-xs ${
                  copiedId === prompt.id
                    ? "bg-green-500/75 shadow-green-500/20"
                    : "bg-blue-600 shadow-sky-400/35 hover:bg-cyan-300 hover:shadow-sky-400/30"
                }`}
              >
                {copiedId === prompt.id ? "✓ Copiado!" : "Copiar"}
              </button>

            </div>
          </div>

        </div>
      </article>

    ))}

  </div>

) : (

  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-20 text-center">

    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/30 text-2xl">
      🔎
    </div>

    <h4 className="text-lg font-semibold text-white">
      Nenhum prompt encontrado
    </h4>

    <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
      Tente alterar sua busca, filtros ou categoria.
    </p>

  </div>

)}

</section>
)}
  
</div>

  </div>
{/* MENU MOBILE */}
<nav className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around border-t border-white/10 bg-[#080a0f]/95 px-2 py-3 backdrop-blur-xl lg:hidden">


  {/* INÍCIO */}
  <button
    onClick={() => {
      setActivePage("home");
      setShowFavorites(false);


      setTimeout(() => {
  document.getElementById("biblioteca")?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}, 100);
    }}
    className="flex flex-col items-center gap-1 px-3 py-1 text-[10px] text-gray-400 transition hover:text-sky-300"
  >
    <span className="text-xl">⌂</span>
    Início
  </button>




  {/* EXPLORAR */}
  <button
    onClick={() => {
  setActivePage("explorar");
  setShowFavorites(false);

  setTimeout(() => {
    document.getElementById("biblioteca")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, 100);
}}

    className="flex flex-col items-center gap-1 px-3 py-1 text-[10px] text-gray-400 transition hover:text-sky-300"
  >
    <span className="text-xl">⌕</span>
    Explorar
  </button>




  {/* FAVORITOS */}
  <button
    onClick={() => {
      setActivePage("home");
      setShowFavorites(true);


      setTimeout(() => {
        document.getElementById("lista-prompts")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    }}
    className="flex flex-col items-center gap-1 px-3 py-1 text-[10px] text-gray-400 transition hover:text-sky-300"
  >
    <span className="text-xl">
      {showFavorites ? "♥" : "♡"}
    </span>
    Favoritos
  </button>




  {/* RECENTES */}
  <button
    onClick={() => {
      setActivePage("recentes");
setShowFavorites(false);

setTimeout(() => {
  document.getElementById("recentes")?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}, 100);
    }}
    className="flex flex-col items-center gap-1 px-3 py-1 text-[10px] text-gray-400 transition hover:text-sky-300"
  >
    <span className="text-xl">◷</span>
    Recentes
  </button>






</nav>

</main>
  );
}