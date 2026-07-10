import { useEffect, useState } from "react";
import "./index.css";

const API_URL = "http://localhost:3000";

const emptyProductForm = {
  name: "",
  description: "",
  price: "",
  emoji: "🍰",
  stock: "",
  available: true
};

const emptyCardData = {
  number: "",
  name: "",
  expiry: "",
  cvv: ""
};

function App() {
  const [user, setUser] = useState(null);

  const [loginData, setLoginData] = useState({
    username: "",
    password: ""
  });

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [cart, setCart] = useState([]);
  const [message, setMessage] = useState("");

  const [paymentMethod, setPaymentMethod] = useState("efectivo");
  const [cardData, setCardData] = useState(emptyCardData);

  const [rewardStatus, setRewardStatus] = useState(null);
  const [rewardResult, setRewardResult] = useState(null);
  const [coupons, setCoupons] = useState([]);
  const [selectedCoupon, setSelectedCoupon] = useState("");
  const [couponPreview, setCouponPreview] = useState(null);

  const [aiQuestion, setAiQuestion] = useState("");
  const [aiAnswer, setAiAnswer] = useState("");
  const [adminSummary, setAdminSummary] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);

  const [productForm, setProductForm] = useState(emptyProductForm);
  const [editingProductId, setEditingProductId] = useState(null);

  async function login(e) {
    e.preventDefault();

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(loginData)
      });

      const data = await response.json();

      if (!data.success) {
        alert("Usuario o contraseña incorrectos");
        return;
      }

      setUser(data.user);
      setMessage(`Bienvenido ${data.user.username}`);
    } catch {
      alert("No se pudo conectar con el backend");
    }
  }

  async function loadProducts() {
    const response = await fetch(`${API_URL}/api/products`);
    const data = await response.json();
    setProducts(data);
  }

  async function loadOrders() {
    const response = await fetch(`${API_URL}/api/orders`);
    const data = await response.json();
    setOrders(data);
  }

  async function loadNotifications(username) {
    const response = await fetch(`${API_URL}/api/notifications/${username}`);
    const data = await response.json();
    setNotifications(data);
  }

  async function loadRewardStatus(username) {
    const response = await fetch(`${API_URL}/api/rewards/${username}`);
    const data = await response.json();
    setRewardStatus(data);
  }

  async function loadCoupons(username) {
    const response = await fetch(`${API_URL}/api/rewards/coupons/${username}`);
    const data = await response.json();
    setCoupons(data.activeCoupons || []);
  }

  useEffect(() => {
    if (user) {
      loadProducts();
      loadOrders();

      if (user.role === "CLIENTE") {
        loadNotifications(user.username);
        loadRewardStatus(user.username);
        loadCoupons(user.username);
      }
    }
  }, [user]);

  function addToCart(product) {
    if (!product.available) {
      alert("Este producto no está disponible");
      return;
    }

    if (Number(product.stock) <= 0) {
      alert("Este producto no tiene stock");
      return;
    }

    const existingQuantity = cart.filter((item) => item.id === product.id).length;

    if (existingQuantity >= Number(product.stock)) {
      alert("No puedes agregar más unidades que el stock disponible");
      return;
    }

    setCart([...cart, product]);
    setMessage(`${product.name} agregado al carrito`);
    setCouponPreview(null);
  }

  function removeFromCart(indexToRemove) {
    const newCart = cart.filter((_, index) => index !== indexToRemove);
    setCart(newCart);
    setCouponPreview(null);
  }

  function buildOrderItems() {
    const groupedItems = [];

    cart.forEach((product) => {
      const existingItem = groupedItems.find(
        (item) => item.productId === product.id
      );

      if (existingItem) {
        existingItem.quantity = existingItem.quantity + 1;
      } else {
        groupedItems.push({
          productId: product.id,
          quantity: 1
        });
      }
    });

    return groupedItems;
  }

  async function spinWheel() {
    try {
      const response = await fetch(`${API_URL}/api/rewards/spin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          username: user.username
        })
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "No se pudo girar la ruleta");
        setRewardResult(data);
        return;
      }

      setRewardResult(data);
      setMessage(data.message);

      loadRewardStatus(user.username);
      loadCoupons(user.username);
    } catch {
      alert("Error conectando con la ruleta");
    }
  }

  async function validateSelectedCoupon() {
    if (!selectedCoupon) {
      alert("Selecciona un cupón primero");
      return;
    }

    if (cart.length === 0) {
      alert("Agrega productos al carrito primero");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/rewards/coupons/validate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          username: user.username,
          code: selectedCoupon,
          total: cartTotal
        })
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Cupón inválido");
        setCouponPreview(null);
        return;
      }

      setCouponPreview(data);
      setMessage("Cupón aplicado correctamente");
    } catch {
      alert("Error validando cupón");
    }
  }

  async function createOrder() {
    if (cart.length === 0) {
      alert("Agrega productos al carrito primero");
      return;
    }

    if (paymentMethod === "tarjeta") {
      if (
        !cardData.number ||
        !cardData.name ||
        !cardData.expiry ||
        !cardData.cvv
      ) {
        alert("Completa los datos de la tarjeta");
        return;
      }
    }

    const items = buildOrderItems();

    const payload = {
      client_name: user.username,
      items,
      payment_method: paymentMethod
    };

    if (paymentMethod === "tarjeta") {
      payload.card = cardData;
    }

    if (selectedCoupon) {
      payload.coupon_code = selectedCoupon;
    }

    try {
      const response = await fetch(`${API_URL}/api/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "No se pudo crear el pedido");
        return;
      }

      setCart([]);
      setCardData(emptyCardData);
      setPaymentMethod("efectivo");
      setSelectedCoupon("");
      setCouponPreview(null);
      setMessage("Pedido creado, cupón aplicado, pago verificado y stock actualizado");

      loadOrders();
      loadProducts();
      loadCoupons(user.username);
      loadNotifications(user.username);
    } catch {
      alert("Error conectando con el backend");
    }
  }

  async function updateStatus(orderId, status) {
    const response = await fetch(`${API_URL}/api/orders/${orderId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ status })
    });

    if (response.ok) {
      setMessage(`Pedido #${orderId} actualizado a ${status}`);
      loadOrders();
    }
  }

  async function askAIRecommendation() {
    if (!aiQuestion.trim()) {
      alert("Escribe qué tipo de postre quieres");
      return;
    }

    setLoadingAI(true);
    setAiAnswer("");

    try {
      const response = await fetch(`${API_URL}/api/ai/recommend-dessert`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: aiQuestion
        })
      });

      const data = await response.json();
      setAiAnswer(data.recommendation || "No se pudo generar recomendación.");
    } catch {
      setAiAnswer("No se pudo conectar con la IA.");
    }

    setLoadingAI(false);
  }

  async function generateAdminSummary() {
    setLoadingAI(true);
    setAdminSummary("");

    try {
      const response = await fetch(`${API_URL}/api/ai/admin-summary`, {
        method: "POST"
      });

      const data = await response.json();
      setAdminSummary(data.summary || "No se pudo generar resumen.");
    } catch {
      setAdminSummary("No se pudo conectar con la IA.");
    }

    setLoadingAI(false);
  }

  async function saveProduct(e) {
    e.preventDefault();

    if (!productForm.name || !productForm.price || !productForm.stock) {
      alert("Completa nombre, precio y stock");
      return;
    }

    const payload = {
      name: productForm.name,
      description: productForm.description,
      price: Number(productForm.price),
      emoji: productForm.emoji,
      stock: Number(productForm.stock),
      available: productForm.available
    };

    if (editingProductId) {
      const response = await fetch(`${API_URL}/api/products/${editingProductId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        setMessage("Producto actualizado correctamente");
      }
    } else {
      const response = await fetch(`${API_URL}/api/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        setMessage("Producto creado correctamente");
      }
    }

    setProductForm(emptyProductForm);
    setEditingProductId(null);
    loadProducts();
  }

  function editProduct(product) {
    setEditingProductId(product.id);

    setProductForm({
      name: product.name,
      description: product.description,
      price: product.price,
      emoji: product.emoji,
      stock: product.stock,
      available: product.available
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  async function toggleProduct(product) {
    const response = await fetch(`${API_URL}/api/products/${product.id}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        available: !product.available
      })
    });

    if (response.ok) {
      setMessage(
        !product.available
          ? "Producto activado correctamente"
          : "Producto desactivado correctamente"
      );
      loadProducts();
    }
  }

  function cancelEdit() {
    setProductForm(emptyProductForm);
    setEditingProductId(null);
  }

  function logout() {
    setUser(null);
    setCart([]);
    setOrders([]);
    setNotifications([]);
    setLoginData({ username: "", password: "" });
    setAiQuestion("");
    setAiAnswer("");
    setAdminSummary("");
    setProductForm(emptyProductForm);
    setEditingProductId(null);
    setPaymentMethod("efectivo");
    setCardData(emptyCardData);
    setRewardStatus(null);
    setRewardResult(null);
    setCoupons([]);
    setSelectedCoupon("");
    setCouponPreview(null);
  }

  const clientOrders = orders.filter((order) => order.client_name === user?.username);

  const totalSales = orders.reduce((sum, order) => {
    return sum + Number(order.total || 0);
  }, 0);

  const lowStockProducts = products.filter((product) => Number(product.stock) <= 5);

  const cartTotal = cart.reduce((sum, product) => {
    return sum + Number(product.price);
  }, 0);

  if (!user) {
    return (
      <div className="login-page">
        <div className="login-card">
          <h1>UDLAFood</h1>
          <p>Sistema de pedidos de postres</p>

          <form onSubmit={login}>
            <input
              type="text"
              placeholder="Usuario"
              value={loginData.username}
              onChange={(e) =>
                setLoginData({ ...loginData, username: e.target.value })
              }
            />

            <input
              type="password"
              placeholder="Contraseña"
              value={loginData.password}
              onChange={(e) =>
                setLoginData({ ...loginData, password: e.target.value })
              }
            />

            <button type="submit">Iniciar sesión</button>
          </form>

          <div className="credentials">
            <p><strong>Admin:</strong> admin / admin</p>
            <p><strong>Cliente:</strong> cliente / cliente</p>
            <p><strong>Usuarios extra:</strong> A001 / A001 hasta A005 / A005</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <nav className="navbar">
        <div>
          <h2>UDLAFood</h2>
          <span>
            {user.role === "ADMIN" ? "Panel Administrador" : "Panel Cliente"}
          </span>
        </div>

        <button onClick={logout}>Cerrar sesión</button>
      </nav>

      {message && <div className="alert">{message}</div>}

      {user.role === "CLIENTE" && (
        <main className="layout">
          <section>
            <h2>Postres disponibles</h2>

            <div className="products-grid">
              {products
                .filter((product) => product.available)
                .map((product) => (
                  <div className="product-card" key={product.id}>
                    <div className="emoji">{product.emoji || "🍰"}</div>
                    <h3>{product.name}</h3>
                    <p>{product.description}</p>
                    <strong>${product.price}</strong>
                    <span>Stock: {product.stock}</span>

                    <button onClick={() => addToCart(product)}>
                      Agregar
                    </button>
                  </div>
                ))}
            </div>

            <div className="ai-card">
              <h2>🎡 Ruleta de la suerte UDLAFood</h2>
              <p>Gira una vez al día y gana cupones o postres gratis.</p>

              {rewardStatus && (
                <p>
                  <strong>Estado:</strong> {rewardStatus.message}
                </p>
              )}

              <button
                onClick={spinWheel}
                disabled={rewardStatus && !rewardStatus.canSpinToday}
              >
                {rewardStatus && !rewardStatus.canSpinToday
                  ? "Ya giraste hoy"
                  : "Girar ruleta"}
              </button>

              {rewardResult && (
                <div className="ai-answer">
                  <strong>Resultado:</strong>
                  <p>{rewardResult.message}</p>

                  {rewardResult.spin && (
                    <p>Premio: {rewardResult.spin.rewardLabel}</p>
                  )}

                  {rewardResult.coupon && (
                    <>
                      <p>Código: {rewardResult.coupon.code}</p>
                      <p>Expira: {new Date(rewardResult.coupon.expiresAt).toLocaleDateString()}</p>
                    </>
                  )}
                </div>
              )}

              <h3>Mis cupones activos</h3>

              {coupons.length === 0 ? (
                <p>No tienes cupones activos.</p>
              ) : (
                coupons.map((coupon) => (
                  <div className="notification" key={coupon.id}>
                    <strong>{coupon.label}</strong>
                    <p>Código: {coupon.code}</p>
                    <p>Expira: {new Date(coupon.expiresAt).toLocaleDateString()}</p>
                  </div>
                ))
              )}
            </div>

            <div className="ai-card">
              <h2>🤖 Asistente IA UDLAFood</h2>
              <p>
                Escríbele como si fuera un vendedor. Puedes pedir algo dulce,
                barato, fresco, con chocolate o para compartir.
              </p>

              <textarea
                placeholder="Ejemplo: quiero algo frío, con frutas y que no sea tan pesado..."
                value={aiQuestion}
                onChange={(e) => setAiQuestion(e.target.value)}
              />

              <div className="quick-prompts">
                <button onClick={() => setAiQuestion("Quiero algo con chocolate y bien dulce")}>
                  Chocolate
                </button>

                <button onClick={() => setAiQuestion("Quiero algo fresco con frutas")}>
                  Fresco
                </button>

                <button onClick={() => setAiQuestion("Quiero algo económico")}>
                  Económico
                </button>

                <button onClick={() => setAiQuestion("Quiero un postre clásico")}>
                  Clásico
                </button>
              </div>

              <button onClick={askAIRecommendation} disabled={loadingAI}>
                {loadingAI ? "Consultando IA..." : "Recomendar postre"}
              </button>

              {aiAnswer && (
                <div className="ai-answer">
                  <strong>Respuesta IA:</strong>
                  <p>{aiAnswer}</p>
                </div>
              )}
            </div>
          </section>

          <aside className="side-card">
            <h2>Carrito</h2>

            {cart.length === 0 ? (
              <p>No hay productos en el carrito.</p>
            ) : (
              cart.map((item, index) => (
                <div className="cart-item" key={index}>
                  <span>
                    {item.emoji || "🍰"} {item.name} - ${item.price}
                  </span>

                  <button onClick={() => removeFromCart(index)}>
                    X
                  </button>
                </div>
              ))
            )}

            <h3>Total: ${cartTotal.toFixed(2)}</h3>

            <div className="payment-box">
              <h2>Cupón</h2>

              {coupons.length === 0 ? (
                <p>No tienes cupones para aplicar.</p>
              ) : (
                <>
                  <select
                    value={selectedCoupon}
                    onChange={(e) => {
                      setSelectedCoupon(e.target.value);
                      setCouponPreview(null);
                    }}
                  >
                    <option value="">Sin cupón</option>
                    {coupons.map((coupon) => (
                      <option value={coupon.code} key={coupon.id}>
                        {coupon.label} - {coupon.code}
                      </option>
                    ))}
                  </select>

                  <button onClick={validateSelectedCoupon}>
                    Aplicar cupón
                  </button>
                </>
              )}

              {couponPreview && (
                <div className="ai-answer">
                  <p>Subtotal: ${couponPreview.originalTotal}</p>
                  <p>Descuento: ${couponPreview.discountAmount}</p>
                  <strong>Total final: ${couponPreview.finalTotal}</strong>
                </div>
              )}
            </div>

            <div className="payment-box">
              <h2>Pago</h2>

              <label className="check-row">
                <input
                  type="radio"
                  name="payment"
                  value="efectivo"
                  checked={paymentMethod === "efectivo"}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                />
                Efectivo
              </label>

              <label className="check-row">
                <input
                  type="radio"
                  name="payment"
                  value="tarjeta"
                  checked={paymentMethod === "tarjeta"}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                />
                Tarjeta de crédito
              </label>

              {paymentMethod === "tarjeta" && (
                <div className="card-form">
                  <input
                    type="text"
                    placeholder="Número de tarjeta"
                    value={cardData.number}
                    onChange={(e) =>
                      setCardData({ ...cardData, number: e.target.value })
                    }
                  />

                  <input
                    type="text"
                    placeholder="Nombre en la tarjeta"
                    value={cardData.name}
                    onChange={(e) =>
                      setCardData({ ...cardData, name: e.target.value })
                    }
                  />

                  <input
                    type="text"
                    placeholder="Fecha 12/30"
                    value={cardData.expiry}
                    onChange={(e) =>
                      setCardData({ ...cardData, expiry: e.target.value })
                    }
                  />

                  <input
                    type="text"
                    placeholder="CVV"
                    value={cardData.cvv}
                    onChange={(e) =>
                      setCardData({ ...cardData, cvv: e.target.value })
                    }
                  />
                </div>
              )}
            </div>

            <button onClick={createOrder}>Crear pedido y pagar</button>

            <h2>Mis pedidos</h2>

            <button onClick={loadOrders}>Actualizar pedidos</button>

            {clientOrders.length === 0 ? (
              <p>No tienes pedidos todavía.</p>
            ) : (
              clientOrders.map((order) => (
                <div className="mini-order" key={order.id}>
                  <strong>Pedido #{order.id}</strong>
                  <p>Subtotal: ${order.original_total || order.total}</p>
                  <p>Descuento: ${order.discount_amount || 0}</p>
                  <p>Total: ${order.total}</p>
                  <p>Cupón: {order.coupon_code || "No usado"}</p>
                  <p>Pago: {order.payment_method || "efectivo"}</p>
                  <p>Estado pago: {order.payment_status || "PENDIENTE"}</p>
                  <span className={`badge ${order.status}`}>
                    {order.status}
                  </span>
                </div>
              ))
            )}

            <h2>Mis notificaciones</h2>

            <button onClick={() => loadNotifications(user.username)}>
              Actualizar notificaciones
            </button>

            {notifications.length === 0 ? (
              <p>No hay notificaciones.</p>
            ) : (
              notifications.map((notification) => (
                <div className="notification" key={notification.id}>
                  {notification.message}
                </div>
              ))
            )}
          </aside>
        </main>
      )}

      {user.role === "ADMIN" && (
        <main className="admin-panel">
          <div className="stats-grid">
            <div className="stat-card">
              <span>Pedidos</span>
              <strong>{orders.length}</strong>
            </div>

            <div className="stat-card">
              <span>Ventas</span>
              <strong>${totalSales.toFixed(2)}</strong>
            </div>

            <div className="stat-card">
              <span>Productos</span>
              <strong>{products.length}</strong>
            </div>

            <div className="stat-card">
              <span>Bajo stock</span>
              <strong>{lowStockProducts.length}</strong>
            </div>
          </div>

          <div className="ai-card">
            <h2>📊 Resumen inteligente Gemini</h2>
            <p>
              Analiza pedidos, ventas, inventario y recomendaciones para la cafetería.
            </p>

            <button onClick={generateAdminSummary} disabled={loadingAI}>
              {loadingAI ? "Generando resumen..." : "Generar resumen IA"}
            </button>

            {adminSummary && (
              <div className="ai-answer">
                <strong>Resumen IA:</strong>
                <p>{adminSummary}</p>
              </div>
            )}
          </div>

          <section className="product-manager">
            <h2>{editingProductId ? "Editar producto" : "Crear producto"}</h2>

            <form onSubmit={saveProduct} className="product-form">
              <input
                type="text"
                placeholder="Nombre del producto"
                value={productForm.name}
                onChange={(e) =>
                  setProductForm({ ...productForm, name: e.target.value })
                }
              />

              <input
                type="text"
                placeholder="Descripción"
                value={productForm.description}
                onChange={(e) =>
                  setProductForm({ ...productForm, description: e.target.value })
                }
              />

              <input
                type="number"
                step="0.01"
                placeholder="Precio"
                value={productForm.price}
                onChange={(e) =>
                  setProductForm({ ...productForm, price: e.target.value })
                }
              />

              <input
                type="text"
                placeholder="Emoji"
                value={productForm.emoji}
                onChange={(e) =>
                  setProductForm({ ...productForm, emoji: e.target.value })
                }
              />

              <input
                type="number"
                placeholder="Stock"
                value={productForm.stock}
                onChange={(e) =>
                  setProductForm({ ...productForm, stock: e.target.value })
                }
              />

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={productForm.available}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      available: e.target.checked
                    })
                  }
                />
                Disponible
              </label>

              <button type="submit">
                {editingProductId ? "Guardar cambios" : "Crear producto"}
              </button>

              {editingProductId && (
                <button type="button" onClick={cancelEdit}>
                  Cancelar edición
                </button>
              )}
            </form>
          </section>

          <section className="products-admin">
            <div className="admin-header">
              <h2>Productos e inventario</h2>
              <button onClick={loadProducts}>Actualizar productos</button>
            </div>

            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Producto</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th>Disponible</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td>{product.id}</td>
                    <td>
                      {product.emoji || "🍰"} {product.name}
                    </td>
                    <td>${product.price}</td>
                    <td>{product.stock}</td>
                    <td>{product.available ? "Sí" : "No"}</td>
                    <td>
                      <button onClick={() => editProduct(product)}>
                        Editar
                      </button>

                      <button onClick={() => toggleProduct(product)}>
                        {product.available ? "Desactivar" : "Activar"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="orders-admin">
            <div className="admin-header">
              <h2>Pedidos</h2>

              <button onClick={loadOrders}>
                Actualizar pedidos
              </button>
            </div>

            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Cliente</th>
                  <th>Subtotal</th>
                  <th>Descuento</th>
                  <th>Total</th>
                  <th>Cupón</th>
                  <th>Pago</th>
                  <th>Estado pago</th>
                  <th>Estado pedido</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>{order.id}</td>
                    <td>{order.client_name}</td>
                    <td>${order.original_total || order.total}</td>
                    <td>${order.discount_amount || 0}</td>
                    <td>${order.total}</td>
                    <td>{order.coupon_code || "No usado"}</td>
                    <td>{order.payment_method || "efectivo"}</td>
                    <td>{order.payment_status || "PENDIENTE"}</td>
                    <td>
                      <span className={`badge ${order.status}`}>
                        {order.status}
                      </span>
                    </td>
                    <td>
                      <button
                        onClick={() =>
                          updateStatus(order.id, "EN_PREPARACION")
                        }
                      >
                        En preparación
                      </button>

                      <button onClick={() => updateStatus(order.id, "LISTO")}>
                        Listo
                      </button>

                      <button
                        onClick={() => updateStatus(order.id, "ENTREGADO")}
                      >
                        Entregado
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </main>
      )}
    </div>
  );
}

export default App;