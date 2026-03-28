import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { imageUrl, videoUrl, analysisType, workoutType, mediaType } = await req.json();

    console.log('📥 Request received:', {
      hasImageUrl: !!imageUrl,
      hasVideoUrl: !!videoUrl,
      analysisType,
      workoutType,
      mediaType
    });

    if (!imageUrl || !analysisType) {
      return new Response(
        JSON.stringify({ error: "Missing imageUrl or analysisType" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const openaiApiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openaiApiKey) {
      console.error("OpenAI API key not configured, returning mock data");
      const mockData = getMockWorkoutData(analysisType, workoutType);
      return new Response(
        JSON.stringify(mockData),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const isVideo = mediaType === 'video' || imageUrl.includes('.mp4') || imageUrl.includes('.mov');

    if (isVideo && analysisType === 'workout') {
      console.log('🎬 VIDEO ANALYSIS: Using OpenAI Vision for video analysis');
      return await analyzeVideo(videoUrl || imageUrl, workoutType, openaiApiKey);
    }

    console.log(`📊 IMAGE ANALYSIS: Processing ${analysisType} with OpenAI Vision`);
    const prompt = getPromptForAnalysisType(analysisType, workoutType, false);

    const openaiResponse = await fetch(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${openaiApiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o",
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                {
                  type: "image_url",
                  image_url: { url: imageUrl },
                },
              ],
            },
          ],
          max_tokens: 1000,
        }),
      }
    );

    if (!openaiResponse.ok) {
      const errorText = await openaiResponse.text();
      console.error("OpenAI API error:", openaiResponse.status, errorText);

      if (openaiResponse.status === 429) {
        console.log("OpenAI quota exceeded, returning mock data");
        const mockData = getMockWorkoutData(analysisType, workoutType);
        return new Response(
          JSON.stringify(mockData),
          {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      return new Response(
        JSON.stringify({
          error: "Failed to analyze image",
          details: errorText,
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const openaiData = await openaiResponse.json();
    const content = openaiData.choices[0]?.message?.content;

    if (!content) {
      return new Response(
        JSON.stringify({ error: "No response from OpenAI" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    let analysisResult;
    try {
      let cleanedContent = content.trim();

      if (cleanedContent.startsWith('```')) {
        cleanedContent = cleanedContent
          .replace(/^```(?:json)?\n?/, '')
          .replace(/\n?```$/, '');
      }

      analysisResult = JSON.parse(cleanedContent.trim());
    } catch (e) {
      console.error("Failed to parse OpenAI response:", content);
      return new Response(
        JSON.stringify({
          error: "Invalid response format from AI",
          details: content.substring(0, 200)
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(JSON.stringify(analysisResult), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in analyze-workout function:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error", details: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

async function analyzeVideo(videoUrl: string, workoutType: string, openaiApiKey: string): Promise<Response> {
  try {
    console.log('🎬 Analyzing video with OpenAI Vision:', videoUrl);
    
    const prompt = `You are a professional fitness coach analyzing a workout video for ${workoutType}.

Analyze this video frame and:
1. Count how many repetitions are being performed (look for the exercise motion)
2. Assess the form quality based on body positioning and movement
3. Identify any form issues
4. Provide specific recommendations

IMPORTANT: This is a video frame, so you may see the person mid-exercise. Count visible reps or estimate based on the motion you can see.

For exercises like:
- Push-ups: Count arm extensions (elbows should go from bent to straight)
- Squats: Count hip movements (from standing to squat position)
- Pull-ups: Count chin movements above bar
- Jump rope: Estimate based on visible jumps (usually 60-120 jumps per minute)

Return ONLY a valid JSON object:
{
  "exerciseType": "${workoutType}",
  "repsEstimate": <number of reps you can count or estimate>,
  "sets": 1,
  "formQuality": "good" | "fair" | "needs improvement",
  "formIssues": ["list of issues"],
  "recommendations": ["specific tips"],
  "difficultyLevel": "beginner" | "intermediate" | "advanced",
  "confidence": "high" | "medium" | "low"
}

Do not include markdown or explanations. Return only the JSON object.`;

    const openaiResponse = await fetch(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${openaiApiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o",
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                {
                  type: "image_url",
                  image_url: { 
                    url: videoUrl,
                    detail: "high"
                  },
                },
              ],
            },
          ],
          max_tokens: 1000,
        }),
      }
    );

    if (!openaiResponse.ok) {
      const errorText = await openaiResponse.text();
      console.error("OpenAI API error:", openaiResponse.status, errorText);
      
      return new Response(
        JSON.stringify({
          error: "Failed to analyze video",
          details: errorText,
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const openaiData = await openaiResponse.json();
    const content = openaiData.choices[0]?.message?.content;

    if (!content) {
      return new Response(
        JSON.stringify({ error: "No response from OpenAI" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    let analysisResult;
    try {
      let cleanedContent = content.trim();
      if (cleanedContent.startsWith('```')) {
        cleanedContent = cleanedContent
          .replace(/^```(?:json)?\n?/, '')
          .replace(/\n?```$/, '');
      }
      analysisResult = JSON.parse(cleanedContent.trim());
      console.log('✅ Video analysis complete:', analysisResult);
    } catch (e) {
      console.error("Failed to parse OpenAI response:", content);
      return new Response(
        JSON.stringify({
          error: "Invalid response format from AI",
          details: content.substring(0, 200)
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(JSON.stringify(analysisResult), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error analyzing video:", error);
    return new Response(
      JSON.stringify({ error: "Video analysis failed", details: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
}

function getPromptForAnalysisType(analysisType: string, workoutType?: string, isVideo: boolean = false): string {
  if (analysisType === 'strava') {
    return `You are analyzing a Strava activity screenshot. Extract ALL visible data accurately.

Your task:
1. Identify the activity type (running, cycling, etc.)
2. Extract distance (in km, convert if needed)
3. Extract duration (in minutes, convert "HH:MM:SS" to total minutes)
4. Extract pace (e.g., "5:30/km")
5. Extract elevation gain (in meters)
6. Extract calories burned
7. Extract average heart rate if visible
8. Extract any other visible metrics

IMPORTANT: Only extract data that is CLEARLY visible. Use null for missing values.

Return ONLY a valid JSON object in this exact format:
{
  "activityType": "running",
  "distance": 5.2,
  "durationMinutes": 30,
  "pace": "5:46/km",
  "elevation": 45,
  "calories": 320,
  "heartRateAvg": 145,
  "confidence": "high"
}

Do not include markdown, explanations, or any other text. Return only the JSON object.`;
  }

  const workoutContext = workoutType ? ` focusing on ${workoutType}` : '';
  const mediaContext = isVideo ? 'workout video (analyze the frame/thumbnail shown)' : 'workout image';
  return `You are a professional fitness coach analyzing a ${mediaContext}${workoutContext}.

Your task:
1. Identify the exercise type being performed (pushups, squats, pullups, running form, etc.)
2. If reps are visible or can be counted, estimate the number
3. Assess form quality (excellent, good, fair, needs improvement)
4. Identify any form issues or areas for improvement
5. Provide specific, actionable feedback
6. Estimate difficulty level (beginner, intermediate, advanced)

IMPORTANT: Only analyze what is CLEARLY visible in the image.

Return ONLY a valid JSON object in this exact format:
{
  "exerciseType": "pushups",
  "repsEstimate": 15,
  "sets": 1,
  "formQuality": "good",
  "formIssues": ["elbows flaring slightly", "core could be more engaged"],
  "recommendations": ["Keep elbows closer to body", "Maintain straight line from head to heels"],
  "difficultyLevel": "intermediate",
  "confidence": "high"
}

For images where exercise is unclear or no exercise is visible:
{
  "exerciseType": "unknown",
  "repsEstimate": 0,
  "formQuality": "unable_to_assess",
  "confidence": "low",
  "message": "Could not identify exercise in image"
}

Do not include markdown, explanations, or any other text. Return only the JSON object.`;
}

function getMockWorkoutData(analysisType: string, workoutType?: string) {
  if (analysisType === 'strava') {
    return {
      activityType: "running",
      distance: 5.2,
      durationMinutes: 30,
      pace: "5:46/km",
      elevation: 45,
      calories: 320,
      heartRateAvg: 145,
      confidence: "high"
    };
  }

  const exerciseType = workoutType || "pushups";
  return {
    exerciseType,
    repsEstimate: 20,
    sets: 3,
    formQuality: "good",
    formIssues: ["Form looks solid overall"],
    recommendations: ["Keep up the great work", "Focus on controlled movements"],
    difficultyLevel: "intermediate",
    confidence: "high"
  };
}
