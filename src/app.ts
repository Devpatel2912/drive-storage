import Fastify from "fastify";

const app = Fastify({
    logger: true,
});

app.get("/", async () => {
    return{
        success:true,
        message:"Drive storage API is running.",
    };
});

app.get("/health", async () => {
    return{
        success:true,
        messgae:"ok"
    };
});

export default app;