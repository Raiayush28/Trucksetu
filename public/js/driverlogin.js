async function login() {
  const phone = document.getElementById("phone").value.trim();
  const password = document.getElementById("password").value.trim();

  if (!phone || !password) {
    alert("Please fill all fields");
    return;
  }

  try {
    const res = await fetch("/api/driver/login", { // 🔥 FIX: सही route
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ phone, password }),
    });

    // 🔥 पहले text लो (HTML error crash avoid)
    const text = await res.text();

    let data;
    try {
      data = JSON.parse(text);
    } catch (err) {
      console.error("Invalid JSON:", text);
      alert("Server error (HTML response aa raha hai)");
      return;
    }

    if (data.success) {
      alert("Login successful ✅");

      // 🔥 JWT token store
      if (data.token) {
        localStorage.setItem("token", data.token);
      }

      // 🔥 user data store
      localStorage.setItem("driver", JSON.stringify(data.user));

      // 🔥 redirect (EJS route)
      window.location.href = "/dashboard";
    } else {
      alert(data.message || "Login failed");
    }

  } catch (err) {
    console.error(err);
    alert("Network error / server down");
  }
}