import express from "express";
import bodyParser from "body-parser";
//uuid: Used to give each blog post a unique ID
import { v4 as uuidv4 } from "uuid";
//ejs: Templating engine to render dynamic HTML
import ejs from "ejs";
import PG from "pg";
import dotenv from "dotenv";

const app = express();
const port = 3000;

dotenv.config();

// Register EJS engine (for ES modules)
app.engine("ejs", ejs.__express);
app.set("view engine", "ejs");

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

const db=new PG.Client({
  user: process.env.DB_USER,
  host:process.env.DB_HOST,
  database:process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

db.connect();

// Home page route
app.get("/", async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM posts ORDER BY id DESC");
    res.render("index", { posts: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error fetching posts");
  }
});

// Compose form page (GET)
app.get("/compose", (req, res) => {
  res.render("compose");
});

// Handle compose form submission (POST)
app.post("/compose", async (req, res) => {
  const id = uuidv4();
  const { title, content } = req.body;

  try {
    await db.query(
      "INSERT INTO posts (id, title, content) VALUES ($1, $2, $3)",
      [id, title, content]
    );
    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error saving post");
  }
});


// View a single post by ID
app.get("/posts/:id", async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM posts WHERE id = $1", [
      req.params.id,
    ]);
    if (result.rows.length > 0) {
      res.render("post", { post: result.rows[0] });
    } else {
      res.status(404).send("Post not found");
    }
  } catch (err) {
    console.error(err);
    res.status(500).send("Error fetching post");
  }
});


//Edit Post
app.get("/edit/:id", async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM posts WHERE id = $1", [
      req.params.id,
    ]);
    if (result.rows.length > 0) {
      res.render("edit", { post: result.rows[0] });
    } else {
      res.status(404).send("Post not found");
    }
  } catch (err) {
    console.error(err);
    res.status(500).send("Error fetching post");
  }
});

app.post("/edit/:id", async (req, res) => {
  const { title, content } = req.body;
  try {
    await db.query("UPDATE posts SET title = $1, content = $2 WHERE id = $3", [
      title,
      content,
      req.params.id,
    ]);
    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error updating post");
  }
});

//Delete Post
app.post("/delete/:id", async (req, res) => {
  try {
    await db.query("DELETE FROM posts WHERE id = $1", [req.params.id]);
    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error deleting post");
  }
});


// Start server
app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});
