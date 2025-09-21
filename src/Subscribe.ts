import { RedisManager } from "./Redies";
import { insertTodo } from "./db";

const redis = RedisManager.getInstance();

redis.subscriber.subscribe("todo_events");

redis.subscriber.on("message", (channel, message) => {
    const event = JSON.parse(message);
    console.log("Event:", event);
});

async function processQueue() {
    console.log("Worker started...");

    while (true) {
        const todoData = await redis.queueClient.brpop("todo_queue", 0);
        if (todoData) {
            const todo = JSON.parse(todoData[1]);
            const inserted = await insertTodo(todo);
            console.log("Inserted:", inserted);

            redis.publisher.publish("todo_events", JSON.stringify({ 
                type: "TODO_PROCESSED", 
                payload: inserted
                payload: inserted 
            }));

            await redis.queueClient.del("todos:all");
        }
    }
}

processQueue();