import { app } from "./app";

const port = Number(process.env.PORT || (process.env.NODE_ENV === "production" ? 3000 : 3003));
app.listen(port);
console.log(`🦊 Elysia 2 server berjalan di port ${port}`);
