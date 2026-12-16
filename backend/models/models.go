package models

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type User struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	Email     string             `bson:"email" json:"email" binding:"required,email"`
	Password  string             `bson:"password" json:"password,omitempty" binding:"required,min=6"`
	CreatedAt time.Time          `bson:"created_at" json:"created_at"`
}

type Poll struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	CreatorID primitive.ObjectID `bson:"creator_id" json:"creator_id"`
	Question  string             `bson:"question" json:"question" binding:"required,min=3,max=300"`
	Options   []string           `bson:"options" json:"options" binding:"required,min=2,max=10,dive,required,min=1"`
	CreatedAt time.Time          `bson:"created_at" json:"created_at"`
}

type VoteRequest struct {
	OptionIndex int    `json:"option_index" binding:"gte=0"`
	VoterID     string `json:"voter_id" binding:"required"`
}

type PollResponse struct {
	ID        string         `json:"id"`
	Question  string         `json:"question"`
	Options   []string       `json:"options"`
	Votes     map[string]int `json:"votes"`
	Total     int            `json:"total"`
	CreatedAt time.Time      `json:"created_at"`
}
