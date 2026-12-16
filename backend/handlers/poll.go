package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"live-polling-backend/config"
	"live-polling-backend/models"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo/options"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true
	},
}

func getVotesFromRedis(pollID string, numOptions int) (map[string]int, int) {
	key := fmt.Sprintf("poll:%s:votes", pollID)
	raw, _ := config.RedisClient.HGetAll(config.Ctx, key).Result()

	votes := make(map[string]int)
	total := 0
	for i := 0; i < numOptions; i++ {
		idx := strconv.Itoa(i)
		count, _ := strconv.Atoi(raw[idx])
		votes[idx] = count
		total += count
	}
	return votes, total
}

func CreatePoll(c *gin.Context) {
	var input models.Poll
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Question (min 3 chars) and at least 2 non-empty options are required"})
		return
	}

	userIDStr, _ := c.Get("user_id")
	creatorObjID, err := primitive.ObjectIDFromHex(userIDStr.(string))
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid user ID"})
		return
	}

	input.ID = primitive.NewObjectID()
	input.CreatorID = creatorObjID
	input.CreatedAt = time.Now()

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if _, err := config.MongoDB.Collection("polls").InsertOne(ctx, input); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save poll"})
		return
	}

	voteKey := fmt.Sprintf("poll:%s:votes", input.ID.Hex())
	initFields := make(map[string]interface{})
	for i := range input.Options {
		initFields[strconv.Itoa(i)] = 0
	}
	config.RedisClient.HSet(config.Ctx, voteKey, initFields)

	c.JSON(http.StatusCreated, gin.H{"id": input.ID.Hex(), "poll": input})
}

func GetMyPolls(c *gin.Context) {
	userIDStr, _ := c.Get("user_id")
	creatorObjID, _ := primitive.ObjectIDFromHex(userIDStr.(string))

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	opts := options.Find().SetSort(bson.D{{Key: "created_at", Value: -1}})
	cursor, err := config.MongoDB.Collection("polls").Find(ctx, bson.M{"creator_id": creatorObjID}, opts)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch polls"})
		return
	}
	defer cursor.Close(ctx)

	var polls []models.Poll
	if err := cursor.All(ctx, &polls); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to decode polls"})
		return
	}
	if polls == nil {
		polls = []models.Poll{}
	}

	c.JSON(http.StatusOK, polls)
}

func GetPoll(c *gin.Context) {
	pollID := c.Param("id")
	objID, err := primitive.ObjectIDFromHex(pollID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid poll ID"})
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var poll models.Poll
	if err := config.MongoDB.Collection("polls").FindOne(ctx, bson.M{"_id": objID}).Decode(&poll); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Poll not found"})
		return
	}

	votes, total := getVotesFromRedis(pollID, len(poll.Options))

	c.JSON(http.StatusOK, models.PollResponse{
		ID:        poll.ID.Hex(),
		Question:  poll.Question,
		Options:   poll.Options,
		Votes:     votes,
		Total:     total,
		CreatedAt: poll.CreatedAt,
	})
}

func VotePoll(c *gin.Context) {
	pollID := c.Param("id")
	objID, err := primitive.ObjectIDFromHex(pollID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid poll ID"})
		return
	}

	var req models.VoteRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Valid option_index and voter_id are required"})
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var poll models.Poll
	if err := config.MongoDB.Collection("polls").FindOne(ctx, bson.M{"_id": objID}).Decode(&poll); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Poll not found"})
		return
	}

	if req.OptionIndex < 0 || req.OptionIndex >= len(poll.Options) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid option index"})
		return
	}

	votersKey := fmt.Sprintf("poll:%s:voters", pollID)
	added, err := config.RedisClient.SAdd(config.Ctx, votersKey, req.VoterID).Result()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Redis error"})
		return
	}
	if added == 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "You have already voted on this poll"})
		return
	}

	voteKey := fmt.Sprintf("poll:%s:votes", pollID)
	if err := config.RedisClient.HIncrBy(config.Ctx, voteKey, strconv.Itoa(req.OptionIndex), 1).Err(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to record vote"})
		return
	}

	votes, total := getVotesFromRedis(pollID, len(poll.Options))
	payload, _ := json.Marshal(gin.H{
		"votes": votes,
		"total": total,
	})

	channel := fmt.Sprintf("poll:%s:updates", pollID)
	config.RedisClient.Publish(config.Ctx, channel, payload)

	c.JSON(http.StatusOK, gin.H{"message": "Vote recorded", "votes": votes, "total": total})
}

func PollWebSocket(c *gin.Context) {
	pollID := c.Param("id")
	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		return
	}
	defer conn.Close()

	channel := fmt.Sprintf("poll:%s:updates", pollID)
	pubsub := config.RedisClient.Subscribe(config.Ctx, channel)
	defer pubsub.Close()

	done := make(chan struct{})
	go func() {
		defer close(done)
		for {
			if _, _, err := conn.ReadMessage(); err != nil {
				return
			}
		}
	}()

	ch := pubsub.Channel()
	for {
		select {
		case <-done:
			return
		case msg, ok := <-ch:
			if !ok {
				return
			}
			if err := conn.WriteMessage(websocket.TextMessage, []byte(msg.Payload)); err != nil {
				return
			}
		}
	}
}
