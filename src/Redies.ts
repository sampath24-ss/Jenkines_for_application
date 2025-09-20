import Redis from "ioredis";

export class RedisManager {
    private static instance: RedisManager;

    public publisher: Redis;
    public subscriber: Redis;
    public queueClient: Redis;

private constructor() {
    const redisHost = process.env.REDIS_HOST || "127.0.0.1";
    const redisPort = Number(process.env.REDIS_PORT) || 6379;
    const redisPassword = process.env.REDIS_PASSWORD || "mysecretpassword";

    this.publisher = new Redis({ host: redisHost, port: redisPort, password: redisPassword });
    this.subscriber = new Redis({ host: redisHost, port: redisPort, password: redisPassword });
    this.queueClient = new Redis({ host: redisHost, port: redisPort, password: redisPassword });
}

public static getInstance(): RedisManager {
    if (!RedisManager.instance) {
        RedisManager.instance = new RedisManager();
    }
    return RedisManager.instance;
}
}
