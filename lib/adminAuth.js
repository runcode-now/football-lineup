// Admin sends "Authorization: Basic base64(user:pass)" with every request
export function isAdmin(request) {
  const header = request.headers.get("authorization") || "";
  const expectedUser = process.env.ADMIN_USER || "admin";
  const expectedPass = process.env.ADMIN_PASS || "admin";
  const expected = "Basic " + Buffer.from(`${expectedUser}:${expectedPass}`).toString("base64");
  return header === expected;
}

export function unauthorized() {
  return Response.json({ error: "Sai tài khoản hoặc mật khẩu" }, { status: 401 });
}
