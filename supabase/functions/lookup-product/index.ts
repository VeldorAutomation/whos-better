import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { barcode } = await req.json();

    if (!barcode) {
      return new Response(
        JSON.stringify({ error: "Barcode is required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Lookup product in Open Food Facts
    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${barcode}.json`,
      {
        headers: {
          "User-Agent": "FitTracker - Nutrition App",
        },
      }
    );

    if (!response.ok) {
      return new Response(
        JSON.stringify({ error: "Product not found" }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const data = await response.json();

    if (data.status !== 1) {
      return new Response(
        JSON.stringify({ error: "Product not found in database" }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const product = data.product;
    const nutriments = product.nutriments || {};

    // Extract nutrition info per 100g (Open Food Facts standard)
    const nutritionData = {
      name: product.product_name || "Unknown Product",
      brand: product.brands || "",
      servingSize: product.serving_size || "100g",
      macros: {
        kcal: Math.round(nutriments["energy-kcal_100g"] || nutriments["energy-kcal"] || 0),
        protein: Math.round(nutriments.proteins_100g || nutriments.proteins || 0),
        carbs: Math.round(nutriments.carbohydrates_100g || nutriments.carbohydrates || 0),
        fat: Math.round(nutriments.fat_100g || nutriments.fat || 0),
      },
      imageUrl: product.image_url || null,
      barcode: barcode,
    };

    return new Response(JSON.stringify(nutritionData), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Error looking up product:", error);
    return new Response(
      JSON.stringify({ error: "Failed to lookup product" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});