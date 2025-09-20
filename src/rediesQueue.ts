console.log("Script starting...");
import { RedisManager } from "./Redies";
import { insertTodo } from "./db";

console.log("Imports completed");
const redis = RedisManager.getInstance();

    console.log("Worker started, listening to todo_queue...");

async function processQueue() {
    console.log("Worker started, listening to todo_queue...");

    while (true) {
        try {
            const todoData = await redis.queueClient.brpop("todo_queue", 0);
            
            if (todoData) {
                const todo = JSON.parse(todoData[1]);
                const inserted = await insertTodo(todo);
                console.log("Inserted into DB:", inserted);

                redis.publisher.publish("todo_events", JSON.stringify({
                    type: "TODO_PROCESSED",
                    payload: inserted
                }));

                await redis.queueClient.del("todos:all");
                await redis.queueClient.set(`todo:${inserted.id}`, JSON.stringify(inserted), "EX", 300);
            }
        } catch (error) {
            console.error("Queue processing error:", error);
        }
    }
}

async function subscribeToEvents() {
    console.log("Subscriber started, listening to todo_events...");

    redis.subscriber.subscribe("todo_events");

    redis.subscriber.on("message", (channel, message) => {
        try {
            const event = JSON.parse(message);
            console.log(`Received event on ${channel}:`, event);

            switch (event.type) {
                case "TODO_CREATED":
                    console.log("New todo created:", event.payload);
                    break;
                
                case "TODO_PROCESSED":
                    console.log("Todo processed and saved to DB:", event.payload);
                    break;
                
                default:
                    console.log("Unknown event type:", event.type);
            }
        } catch (error) {
            console.error("Error processing event:", error);
        }
    });

    redis.subscriber.on("subscribe", (channel, count) => {
        console.log(`Subscribed to ${channel}. Total subscriptions: ${count}`);
    });

    redis.subscriber.on("error", (error) => {
        console.error("Subscriber error:", error);
    });
}

console.log("Script starting...");

process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});

async function startWorker() {
    await subscribeToEvents();
    processQueue();
}

startWorker();