// Catálogo conectado ao Supabase. O banco é a fonte principal dos produtos e do estoque.
const CatalogAPI = (() => {
  let loadPromise = null;
  let channel = null;
  let refreshTimer = null;

  async function fetchCatalog() {
    if (!window.supabaseClient) throw new Error("O cliente Supabase não foi carregado.");

    const [productsRes, categoriesRes, stockRes] = await Promise.all([
      supabaseClient.from("products")
        .select("id,slug,name,brand,short_description,description,price,compare_at_price,image_url,specs,is_featured,is_new,category_id")
        .eq("is_active", true)
        .order("name"),
      supabaseClient.from("categories").select("id,name").eq("is_active", true),
      supabaseClient.from("stock").select("product_id,quantity")
    ]);

    if (productsRes.error) throw productsRes.error;
    if (categoriesRes.error) throw categoriesRes.error;
    if (stockRes.error) throw stockRes.error;

    const categories = new Map((categoriesRes.data || []).map(item => [item.id, item.name]));
    const stock = new Map((stockRes.data || []).map(item => [item.product_id, Number(item.quantity || 0)]));

    const products = (productsRes.data || []).map(item => ({
      id: item.slug,
      name: item.name,
      brand: item.brand || "",
      category: categories.get(item.category_id) || "Outros",
      price: Number(item.price || 0),
      originalPrice: item.compare_at_price == null ? null : Number(item.compare_at_price),
      stock: stock.get(item.id) || 0,
      image: item.image_url || "",
      shortDescription: item.short_description || "",
      description: item.description || "",
      specs: item.specs || {},
      isFeatured: !!item.is_featured,
      isNew: !!item.is_new
    }));

    PRODUCTS.splice(0, PRODUCTS.length, ...products);
    document.dispatchEvent(new CustomEvent("nexbyte:catalog-updated", { detail: { products } }));
    return [...PRODUCTS];
  }

  function scheduleRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      loadPromise = fetchCatalog().catch(error => {
        console.error("Falha ao atualizar catálogo em tempo real:", error);
        loadPromise = null;
      });
    }, 180);
  }

  return {
    list() {
      if (!loadPromise) {
        loadPromise = fetchCatalog().catch(error => {
          loadPromise = null;
          throw error;
        });
      }
      return loadPromise;
    },
    refresh() {
      loadPromise = fetchCatalog().catch(error => {
        loadPromise = null;
        throw error;
      });
      return loadPromise;
    },
    subscribe() {
      if (!window.supabaseClient || channel) return;
      channel = supabaseClient.channel("nexbyte-catalog-live")
        .on("postgres_changes", { event: "*", schema: "public", table: "products" }, scheduleRefresh)
        .on("postgres_changes", { event: "*", schema: "public", table: "stock" }, scheduleRefresh)
        .on("postgres_changes", { event: "*", schema: "public", table: "categories" }, scheduleRefresh)
        .subscribe(status => {
          if (status === "CHANNEL_ERROR") console.error("Não foi possível conectar as atualizações em tempo real do catálogo.");
        });
    }
  };
})();
