async function register() {
  const name = document.getElementById("name").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const company = document.getElementById("company").value.trim();
  const city = document.getElementById("city").value.trim();
  const password = document.getElementById("password").value.trim();

  // 🔒 Validation
  if (!name || !phone || !company || !city || !password) {
    alert("Please fill all fields ❌");
    return;
  }

  try {
    const res = await fetch("http://localhost:5000/api/broker/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name,
        phone,
        company,
        city,
        password
      })
    });

    // 🔍 response text lo (safe way)
    const text = await res.text();

    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      console.error("❌ Not JSON:", text);
      alert("Server error (invalid response) ❌");
      return;
    }

    if (!res.ok) {
      alert(data.message || "Server error ❌");
      return;
    }

    if (data.success) {
      alert("Registered Successfully ✅");

      // ✅ correct route
      window.location.href = "/broker-login";
    } else {
      alert(data.message || "Registration failed ❌");
    }

  } catch (err) {
    console.error("🔥 Network Error:", err);
    alert("Server connection problem ❌");
  }
}