// Cliente público do Supabase. A chave publishable pode ser usada no navegador;
// a segurança dos dados é garantida pelas políticas RLS do banco.
(() => {
  const url = "https://dmoqitqlpmpdyoozklhy.supabase.co";
  const publishableKey = "sb_publishable_ofsTPrWVYpLZkn90g0uEbQ_Sy9gR-kN";

  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    console.error("Não foi possível carregar o cliente Supabase.");
    return;
  }

  window.supabaseClient = window.supabase.createClient(url, publishableKey);
})();
