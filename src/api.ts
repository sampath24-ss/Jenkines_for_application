import express from 'express'
import bodyParser from 'body-parser'
import { RedisManager } from './Redies';
import { getAllTodos, getTodoById, insertTodo } from './db';

const app = express();
const redis = RedisManager.getInstance();
app.use(bodyParser.json());

app.get('/todos', async(req, res) => {
    try {
        const cacheKey = "todos:all";
        
        const cacheData = await redis.queueClient.get(cacheKey);
        if (cacheData) {
            return res.json(JSON.parse(cacheData));
        }

        const data = await getAllTodos();
        await redis.queueClient.set(cacheKey, JSON.stringify(data), "EX", 300);
        
        res.json(data);
    } catch (error) {
        console.error('Error getting todos:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.get('/todo/:id', async(req, res) => {
    try {
        const { id } = req.params;
        
        const cacheKey = `todo:${id}`;
        
        const cacheData = await redis.queueClient.get(cacheKey);
        if (cacheData) {
            return res.json(JSON.parse(cacheData));
        }

        const data = await getTodoById(id);
        
        if (!data) {
            return res.status(404).json({ error: 'Todo not found' });
        }
        
        await redis.queueClient.set(cacheKey, JSON.stringify(data), "EX", 300);
        res.json(data);
    } catch (error) {
        console.error('Error getting todo:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.post('/todo', async(req,res) => {
    const { id, item, text, title } = req.body;
    
    if(!item && !text && !title){
        return res.status(400).json({ error: 'Missing todo content' });
    }

    const todoData = {
        id: id || null,
        text: item || text || title
    };

    try{
        const savedTodo = await insertTodo(todoData);
        
        await redis.queueClient.lpush('todo_queue', JSON.stringify(savedTodo));

        redis.publisher.publish('todo_events',JSON.stringify({
            type: 'TODO_CREATED', payload: savedTodo
        }))

        res.status(201).json({
            status: 'created',
            todo: savedTodo
        })
    }catch(error){
        console.error('Error creating todo:', error);
        res.status(500).json({
            error: "Internal server error"
        })
    }
})

app.listen(3000);