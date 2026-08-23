async function handleLogout() {
    try {
        const response = await fetch("/api/auth/logout", {
            method: "POST",
            headers: { "Content-Type": "application/json" }
        });
        
        const data = await response.json();
        
        if (data.success) {
            localStorage.clear(); // Clear cached tokens
            window.location.href = "/login";
        }
    } catch (error) {
        console.error("Logout Error:", error);
    }
}