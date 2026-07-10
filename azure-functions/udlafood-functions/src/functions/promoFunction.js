const { app } = require("@azure/functions");

app.http("promoFunction", {
  methods: ["GET", "POST"],
  authLevel: "anonymous",
  handler: async (request, context) => {
    context.log("Azure Function promoFunction ejecutada");

    let username = "cliente";
    let total = 0;

    if (request.method === "POST") {
      try {
        const body = await request.json();
        username = body.username || "cliente";
        total = Number(body.total || 0);
      } catch {
        username = "cliente";
        total = 0;
      }
    } else {
      username = request.query.get("username") || "cliente";
      total = Number(request.query.get("total") || 0);
    }

    let promotion = {
      code: "AZURE-UDLA-10",
      description: "Cupón serverless del 10% generado con Azure Functions",
      discount: 10,
      expiresInDays: 30
    };

    if (total >= 10) {
      promotion = {
        code: "AZURE-UDLA-20",
        description: "Cupón serverless del 20% para compras mayores o iguales a $10",
        discount: 20,
        expiresInDays: 30
      };
    }

    const discountAmount = Number((total * (promotion.discount / 100)).toFixed(2));
    const finalTotal = Number((total - discountAmount).toFixed(2));

    return {
      status: 200,
      jsonBody: {
        success: true,
        source: "Azure Functions",
        message: "Promoción serverless generada correctamente",
        username,
        originalTotal: total,
        promotion,
        discountAmount,
        finalTotal,
        createdAt: new Date()
      }
    };
  }
});