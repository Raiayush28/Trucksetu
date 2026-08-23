async function login() {
  const phone = document.getElementById("phone").value.trim();
  const password = document.getElementById("password").value.trim();

  if (!phone || !password) {
    alert("Fill all fields ❌");
    return;
  }

  try {
    const res = await fetch("/api/broker/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      // 🔥 IMPORTANT (SESSION FIX)
      credentials: "include",

      body: JSON.stringify({ phone, password })
    });

    // 🔍 safe response read
    const text = await res.text();

    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      console.error("❌ Not JSON:", text);
      alert("Server error ❌");
      return;
    }

    if (!res.ok) {
      alert(data.message || "Login failed ❌");
      return;
    }

    if (data.success) {
      alert("Login successful ✅");

      // 🔥 small delay for session save
      setTimeout(() => {
        window.location.href = "/broker-dashboard";
      }, 500);

    } else {
      alert(data.message || "Invalid credentials ❌");
    }

  } catch (err) {
    console.error("🔥 Network Error:", err);
    alert("Server connection problem ❌");
  }
}