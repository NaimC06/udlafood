require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PRODUCTS_PORT || 4002;

let products = [
  {
    id: 1,
    name: "Brownie de chocolate",
    description: "Postre intenso de chocolate, suave por dentro y dulce.",
    price: 1.5,
    stock: 10,
    available: true
  },
  {
    id: 2,
    name: "Cheesecake de frutos rojos",
    description: "Postre fresco con queso crema y salsa de frutos rojos.",
    price: 2.25,
    stock: 8,
    available: true
  },
  {
    id: 3,
    name: "Tres leches",
    description: "Postre clásico, húmedo y dulce.",
    price: 2.0,
    stock: 12,
    available: true
  },
  {
    id: 4,
    name: "Galleta con chispas",
    description: "Galleta económica con chispas de chocolate.",
    price: 1.0,
    stock: 15,
    available: true
  },
  {
    id: 5,
    name: "Mousse de maracuyá",
    description: "Postre frío, fresco y ácido.",
    price: 1.75,
    stock: 6,
    available: true
  },
  {
    id: 6,
    name: "Flan",
    description: "Postre tradicional con caramelo.",
    price: 1.5,
    stock: 5,
    available: true
  }
];

app.get("/health", (req, res) => {
  res.json({
    service: "products-service",
    status: "OK"
  });
});

// Obtener todos los productos
app.get("/products", (req, res) => {
  res.json(products);
});

// IMPORTANTE:
// Estas rutas especiales van ANTES de /products/:id

// Reporte simple de inventario
app.get("/products/inventory/report", (req, res) => {
  const lowStock = products.filter((p) => Number(p.stock) <= 5);
  const unavailable = products.filter((p) => !p.available || Number(p.stock) === 0);

  res.json({
    success: true,
    totalProducts: products.length,
    lowStock,
    unavailable,
    products
  });
});

// Verificar stock antes de crear pedido
app.post("/products/check-stock", (req, res) => {
  const { items } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      success: false,
      ok: false,
      message: "Debe enviar productos para verificar stock"
    });
  }

  for (const item of items) {
    const product = products.find((p) => p.id === Number(item.productId));

    if (!product) {
      return res.status(404).json({
        success: false,
        ok: false,
        message: "Producto no encontrado"
      });
    }

    if (!product.available) {
      return res.status(400).json({
        success: false,
        ok: false,
        message: `El producto ${product.name} no está disponible`
      });
    }

    if (Number(item.quantity) <= 0) {
      return res.status(400).json({
        success: false,
        ok: false,
        message: "La cantidad debe ser mayor a cero"
      });
    }

    if (product.stock < Number(item.quantity)) {
      return res.status(400).json({
        success: false,
        ok: false,
        message: `Stock insuficiente para ${product.name}`,
        product
      });
    }
  }

  res.json({
    success: true,
    ok: true,
    message: "Stock disponible"
  });
});

// Descontar stock después de pago verificado
app.put("/products/discount-stock", (req, res) => {
  const { items } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      success: false,
      ok: false,
      message: "Debe enviar productos para descontar stock"
    });
  }

  // Primero valida todo
  for (const item of items) {
    const product = products.find((p) => p.id === Number(item.productId));

    if (!product) {
      return res.status(404).json({
        success: false,
        ok: false,
        message: "Producto no encontrado"
      });
    }

    if (product.stock < Number(item.quantity)) {
      return res.status(400).json({
        success: false,
        ok: false,
        message: `No hay suficiente stock para ${product.name}`
      });
    }
  }

  // Luego descuenta
  for (const item of items) {
    const product = products.find((p) => p.id === Number(item.productId));
    product.stock = product.stock - Number(item.quantity);

    if (product.stock <= 0) {
      product.stock = 0;
      product.available = false;
    }
  }

  res.json({
    success: true,
    ok: true,
    message: "Stock descontado correctamente",
    products
  });
});

// Crear producto
app.post("/products", (req, res) => {
  const { name, description, price, stock, available } = req.body;

  if (!name || price === undefined || stock === undefined) {
    return res.status(400).json({
      success: false,
      message: "Debe ingresar nombre, precio y stock"
    });
  }

  const newProduct = {
    id: products.length + 1,
    name,
    description: description || "Sin descripción",
    price: Number(price),
    stock: Number(stock),
    available: available !== undefined ? Boolean(available) : true
  };

  products.push(newProduct);

  res.status(201).json({
    success: true,
    message: "Producto creado correctamente",
    product: newProduct
  });
});

// Actualizar producto completo
app.put("/products/:id", (req, res) => {
  const product = products.find((p) => p.id === Number(req.params.id));

  if (!product) {
    return res.status(404).json({
      success: false,
      message: "Producto no encontrado"
    });
  }

  const { name, description, price, stock, available } = req.body;

  if (name !== undefined) product.name = name;
  if (description !== undefined) product.description = description;
  if (price !== undefined) product.price = Number(price);
  if (stock !== undefined) product.stock = Number(stock);
  if (available !== undefined) product.available = Boolean(available);

  res.json({
    success: true,
    message: "Producto actualizado correctamente",
    product
  });
});

// Activar o desactivar producto
app.patch("/products/:id/status", (req, res) => {
  const product = products.find((p) => p.id === Number(req.params.id));

  if (!product) {
    return res.status(404).json({
      success: false,
      message: "Producto no encontrado"
    });
  }

  const { available } = req.body;

  product.available = Boolean(available);

  res.json({
    success: true,
    message: "Estado del producto actualizado",
    product
  });
});

// Actualizar solo stock manualmente desde admin
app.put("/products/:id/stock", (req, res) => {
  const product = products.find((p) => p.id === Number(req.params.id));
  const { stock } = req.body;

  if (!product) {
    return res.status(404).json({
      success: false,
      message: "Producto no encontrado"
    });
  }

  if (stock === undefined || Number(stock) < 0) {
    return res.status(400).json({
      success: false,
      message: "Stock inválido"
    });
  }

  product.stock = Number(stock);

  if (product.stock === 0) {
    product.available = false;
  }

  if (product.stock > 0) {
    product.available = true;
  }

  res.json({
    success: true,
    message: "Stock actualizado correctamente",
    product
  });
});

// Obtener un producto por ID
// Esta ruta va al final para que no choque con check-stock, discount-stock o inventory/report
app.get("/products/:id", (req, res) => {
  const product = products.find((p) => p.id === Number(req.params.id));

  if (!product) {
    return res.status(404).json({
      success: false,
      message: "Producto no encontrado"
    });
  }

  res.json(product);
});

app.listen(PORT, () => {
  console.log(`[Products Service] Corriendo en http://localhost:${PORT}`);
});