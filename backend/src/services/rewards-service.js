require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.REWARDS_SERVICE_PORT || 4006;

// Aquí guardamos los giros y cupones en memoria.
// Para el proyecto está bien porque es simulación.
let spins = [];
let coupons = [];

// Premios con probabilidades equilibradas
const rewards = [
  {
    type: "try_again",
    label: "Sigue intentando",
    probability: 60,
    discount: 0
  },
  {
    type: "discount",
    label: "Cupón 5% de descuento",
    probability: 15,
    discount: 5
  },
  {
    type: "discount",
    label: "Cupón 10% de descuento",
    probability: 10,
    discount: 10
  },
  {
    type: "discount",
    label: "Cupón 15% de descuento",
    probability: 7,
    discount: 15
  },
  {
    type: "free_dessert",
    label: "Postre gratis",
    probability: 5,
    discount: 100
  },
  {
    type: "discount",
    label: "Cupón 20% de descuento",
    probability: 3,
    discount: 20
  }
];

function getTodayDate() {
  return new Date().toISOString().split("T")[0];
}

function addOneMonth() {
  const date = new Date();
  date.setMonth(date.getMonth() + 1);
  return date;
}

function generateCouponCode(username, discount) {
  const random = Math.floor(1000 + Math.random() * 9000);
  return `UDLA-${username}-${discount}-${random}`;
}

function selectReward() {
  const randomNumber = Math.random() * 100;
  let accumulated = 0;

  for (const reward of rewards) {
    accumulated = accumulated + reward.probability;

    if (randomNumber <= accumulated) {
      return reward;
    }
  }

  return rewards[0];
}

app.get("/health", (req, res) => {
  res.json({
    service: "rewards-service",
    status: "OK"
  });
});

// Ver estado de la ruleta para un usuario
app.get("/rewards/:username", (req, res) => {
  const { username } = req.params;
  const today = getTodayDate();

  const spinToday = spins.find(
    (spin) => spin.username === username && spin.date === today
  );

  res.json({
    success: true,
    username,
    canSpinToday: !spinToday,
    message: spinToday
      ? "Ya usaste tu giro diario. Vuelve mañana."
      : "Tienes un giro disponible hoy.",
    lastSpin: spinToday || null
  });
});

// Girar ruleta
app.post("/rewards/spin", (req, res) => {
  const { username } = req.body;

  if (!username) {
    return res.status(400).json({
      success: false,
      message: "Debe enviar el nombre de usuario"
    });
  }

  const today = getTodayDate();

  const spinToday = spins.find(
    (spin) => spin.username === username && spin.date === today
  );

  if (spinToday) {
    return res.status(400).json({
      success: false,
      message: "Ya usaste tu giro diario. Vuelve mañana.",
      spin: spinToday
    });
  }

  const reward = selectReward();

  const spin = {
    id: spins.length + 1,
    username,
    date: today,
    rewardType: reward.type,
    rewardLabel: reward.label,
    discount: reward.discount,
    createdAt: new Date()
  };

  spins.push(spin);

  let coupon = null;

  if (reward.type === "discount" || reward.type === "free_dessert") {
    coupon = {
      id: coupons.length + 1,
      username,
      code: generateCouponCode(username, reward.discount),
      type: reward.type,
      label: reward.label,
      discount: reward.discount,
      used: false,
      createdAt: new Date(),
      expiresAt: addOneMonth()
    };

    coupons.push(coupon);
  }

  res.status(201).json({
    success: true,
    message:
      reward.type === "try_again"
        ? "No ganaste premio esta vez. Sigue intentando mañana."
        : "¡Felicidades! Ganaste un premio.",
    spin,
    coupon
  });
});

// Ver cupones de un usuario
app.get("/rewards/coupons/:username", (req, res) => {
  const { username } = req.params;
  const now = new Date();

  const userCoupons = coupons.filter((coupon) => coupon.username === username);

  const activeCoupons = userCoupons.filter(
    (coupon) => !coupon.used && new Date(coupon.expiresAt) >= now
  );

  const expiredCoupons = userCoupons.filter(
    (coupon) => new Date(coupon.expiresAt) < now
  );

  res.json({
    success: true,
    username,
    activeCoupons,
    expiredCoupons,
    allCoupons: userCoupons
  });
});

// Validar cupón
app.post("/rewards/coupons/validate", (req, res) => {
  const { username, code, total } = req.body;

  if (!username || !code || total === undefined) {
    return res.status(400).json({
      success: false,
      valid: false,
      message: "Debe enviar usuario, código y total"
    });
  }

  const coupon = coupons.find(
    (item) =>
      item.username === username &&
      item.code === code &&
      item.used === false
  );

  if (!coupon) {
    return res.status(404).json({
      success: false,
      valid: false,
      message: "Cupón no encontrado o ya usado"
    });
  }

  if (new Date(coupon.expiresAt) < new Date()) {
    return res.status(400).json({
      success: false,
      valid: false,
      message: "Cupón expirado"
    });
  }

  const discountAmount = Number(total) * (Number(coupon.discount) / 100);
  const finalTotal = Number(total) - discountAmount;

  res.json({
    success: true,
    valid: true,
    message: "Cupón válido",
    coupon,
    originalTotal: Number(total),
    discountAmount: Number(discountAmount.toFixed(2)),
    finalTotal: Number(finalTotal.toFixed(2))
  });
});

// Marcar cupón como usado
app.patch("/rewards/coupons/use", (req, res) => {
  const { username, code } = req.body;

  const coupon = coupons.find(
    (item) =>
      item.username === username &&
      item.code === code &&
      item.used === false
  );

  if (!coupon) {
    return res.status(404).json({
      success: false,
      message: "Cupón no encontrado o ya usado"
    });
  }

  coupon.used = true;
  coupon.usedAt = new Date();

  res.json({
    success: true,
    message: "Cupón marcado como usado",
    coupon
  });
});

// Ver todos los giros, útil para admin o evidencia
app.get("/rewards/admin/spins", (req, res) => {
  res.json({
    success: true,
    totalSpins: spins.length,
    spins
  });
});

// Ver todos los cupones, útil para admin o evidencia
app.get("/rewards/admin/coupons", (req, res) => {
  res.json({
    success: true,
    totalCoupons: coupons.length,
    coupons
  });
});

app.listen(PORT, () => {
  console.log(`[Rewards Service] Corriendo en http://localhost:${PORT}`);
});