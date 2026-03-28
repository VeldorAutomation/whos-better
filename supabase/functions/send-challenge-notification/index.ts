import { createClient } from 'npm:@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const MOTIVATIONAL_MESSAGES = [
  "{winner} just crushed it with {amount} {unit}! Time to step up your game!",
  "{winner} is pulling ahead! Show them who's boss!",
  "{winner} is on fire with {amount} {unit}! Don't let them win!",
  "Uh oh! {winner} just did {amount} {unit}. Can you beat that?",
  "{winner} is winning! Time to prove you're better!",
  "Challenge update: {winner} is ahead! Get moving!",
  "{winner} just logged {amount} {unit}. Your turn to shine!",
];

interface Participant {
  user_id: string;
  current_progress: number;
  profiles: {
    username: string;
    push_token: string | null;
  };
}

interface Challenge {
  exercise_name: string;
  target_unit: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { challenge_id, user_id } = await req.json();

    if (!challenge_id || !user_id) {
      return new Response(
        JSON.stringify({ error: 'challenge_id and user_id are required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: challenge, error: challengeError } = await supabase
      .from('challenges')
      .select('exercise_name, target_unit')
      .eq('id', challenge_id)
      .maybeSingle();

    if (challengeError || !challenge) {
      throw new Error('Challenge not found');
    }

    const { data: participants, error: participantsError } = await supabase
      .from('challenge_participants')
      .select('user_id, current_progress, profiles!inner(username, push_token)')
      .eq('challenge_id', challenge_id)
      .returns<Participant[]>();

    if (participantsError || !participants || participants.length === 0) {
      throw new Error('No participants found');
    }

    const updatingUser = participants.find((p) => p.user_id === user_id);
    if (!updatingUser) {
      throw new Error('Updating user not found in participants');
    }

    const sortedParticipants = [...participants].sort(
      (a, b) => b.current_progress - a.current_progress
    );
    const isLeading = sortedParticipants[0].user_id === user_id;

    if (!isLeading) {
      return new Response(
        JSON.stringify({ message: 'User is not leading, no notifications sent' }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const otherParticipants = participants.filter(
      (p) => p.user_id !== user_id && p.profiles?.push_token
    );

    if (otherParticipants.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No other participants with push tokens' }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const randomMessage =
      MOTIVATIONAL_MESSAGES[Math.floor(Math.random() * MOTIVATIONAL_MESSAGES.length)];
    const messageText = randomMessage
      .replace('{winner}', updatingUser.profiles.username)
      .replace('{amount}', updatingUser.current_progress.toString())
      .replace('{unit}', challenge.target_unit);

    const notifications = otherParticipants.map((participant) => ({
      to: participant.profiles.push_token!,
      sound: 'default',
      title: 'Challenge Update!',
      body: messageText,
      data: { challengeId: challenge_id },
    }));

    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(notifications),
    });

    if (!response.ok) {
      throw new Error(`Expo push notification failed: ${response.statusText}`);
    }

    const result = await response.json();

    return new Response(JSON.stringify({ success: true, result }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error sending notification:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});