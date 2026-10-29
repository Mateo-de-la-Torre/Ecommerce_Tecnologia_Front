export const decodeToken = (token) => {
    if (!token) return null;
  try {
    const payload = token.split(".")[1];
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(normalized), (char) => char.charCodeAt(0));
    const decodedToken = JSON.parse(new TextDecoder().decode(bytes));

    const currentTime = Date.now() / 1000;
    if (currentTime >= decodedToken.exp) return null;

    return decodedToken;
  } catch (error) {
    console.error('Error decodificando el token:', error);
    return null;
  }
};

export const canPurchase = (user) => !user || user.role === "user";

export const getUserDisplay = (user) => {
  const source = user?.name || user?.email?.split("@")[0] || "";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const first = parts[0] ?? "";

  return {
    name: first.charAt(0).toUpperCase() + first.slice(1),
    initials: (parts.length > 1
      ? parts[0][0] + parts[1][0]
      : first.slice(0, 2)
    ).toUpperCase(),
  };
};


 