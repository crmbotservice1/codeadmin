module.exports = {
  apps: [
    {
      name: "adminmaxweb",
      cwd: "/www/wwwroot/admin.maxweb.vn",
      script: "npm",
      args: "start",
      env: {
        NODE_ENV: "production",
        PORT: "3000",
        DATABASE_URL: "postgresql://admin_db:abcd123321@127.0.0.1:5432/admin_db"
      }
    }
  ]
};
