package main

import (
	"log"
	"os"
	"time"

	"live-polling-backend/config"
	"live-polling-backend/handlers"
	"live-polling-backend/middleware"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	// Load .env file (in production, env vars are injected by the host)
	_ = godotenv.Load()

	// Connect to MongoDB and Redis
	config.ConnectDB()

	r := gin.Default()

	// Configure CORS
	frontendURL := os.Getenv("FRONTEND_URL")
	if frontendURL == "" {
		frontendURL = "http://localhost:5173"
	}

	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{frontendURL, "http://localhost:5173"},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	// Public Routes
	api := r.Group("/api")
	{
		api.POST("/auth/signup", handlers.Signup)
		api.POST("/auth/login", handlers.Login)

		api.GET("/polls/:id", handlers.GetPoll)
		api.POST("/polls/:id/vote", handlers.VotePoll)
		api.GET("/polls/:id/ws", handlers.PollWebSocket)
	}

	// Protected Routes (Require Login)
	protected := r.Group("/api")
	protected.Use(middleware.AuthRequired())
	{
		protected.POST("/polls", handlers.CreatePoll)
		protected.GET("/my-polls", handlers.GetMyPolls)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Server running on port %s", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatal(err)
	}
}
