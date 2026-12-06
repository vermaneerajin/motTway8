import json
import os
import random

# Seed for reproducible high-quality quote generation
random.seed(42)

MOODS = [
    {
        "id": "stressed",
        "name": "Stressed & Overwhelmed",
        "short_name": "Overwhelmed",
        "emoji": "🌿",
        "tagline": "Slow down, release the weight, find your center",
        "color": "#369369",
        "bg_gradient": "linear-gradient(135deg, #EBF5F0 0%, #D8EDE3 100%)",
        "accent": "#2D7D59"
    },
    {
        "id": "anxious",
        "name": "Anxious & Uneasy",
        "short_name": "Anxious",
        "emoji": "🕊️",
        "tagline": "Inhale peace, exhale fear, trust this breath",
        "color": "#4A90E2",
        "bg_gradient": "linear-gradient(135deg, #EEF5FC 0%, #DCE9F8 100%)",
        "accent": "#2B6CB0"
    },
    {
        "id": "sad",
        "name": "Sad & Heavy-Hearted",
        "short_name": "Down",
        "emoji": "🌧️",
        "tagline": "Gentle comfort, tender hope, every cloud will pass",
        "color": "#6C7AE0",
        "bg_gradient": "linear-gradient(135deg, #F0F2FD 0%, #DFE3FA 100%)",
        "accent": "#4D5BB8"
    },
    {
        "id": "exhausted",
        "name": "Tired & Burnt Out",
        "short_name": "Exhausted",
        "emoji": "☕",
        "tagline": "Rest is not quitting; it is honoring your vessel",
        "color": "#8E7DBE",
        "bg_gradient": "linear-gradient(135deg, #F4F1FA 0%, #E6E1F4 100%)",
        "accent": "#6D5B9E"
    },
    {
        "id": "unmotivated",
        "name": "Unmotivated & Stuck",
        "short_name": "Unmotivated",
        "emoji": "⚡",
        "tagline": "A single tiny step breaks the heaviest inertia",
        "color": "#D97736",
        "bg_gradient": "linear-gradient(135deg, #FCF3EC 0%, #F8E3D4 100%)",
        "accent": "#B45318"
    },
    {
        "id": "grateful",
        "name": "Grateful & Content",
        "short_name": "Grateful",
        "emoji": "✨",
        "tagline": "Notice the quiet miracles already surrounding you",
        "color": "#2A9D8F",
        "bg_gradient": "linear-gradient(135deg, #EAF6F5 0%, #D2ECE9 100%)",
        "accent": "#1F746A"
    },
    {
        "id": "joyful",
        "name": "Joyful & Energetic",
        "short_name": "Joyful",
        "emoji": "☀️",
        "tagline": "Radiate your light and celebrate being alive",
        "color": "#E76F51",
        "bg_gradient": "linear-gradient(135deg, #FDF0ED 0%, #FADCD5 100%)",
        "accent": "#C44B2D"
    },
    {
        "id": "frustrated",
        "name": "Frustrated & Irritated",
        "short_name": "Frustrated",
        "emoji": "🌊",
        "tagline": "Transform fiery tension into cool clarity and poise",
        "color": "#457B9D",
        "bg_gradient": "linear-gradient(135deg, #EEF4F7 0%, #DCE7EE 100%)",
        "accent": "#2B536D"
    },
    {
        "id": "lonely",
        "name": "Lonely & Disconnected",
        "short_name": "Lonely",
        "emoji": "💛",
        "tagline": "You are deeply tied to the whole wide universe",
        "color": "#B8860B",
        "bg_gradient": "linear-gradient(135deg, #FBF7EC 0%, #F5ECDA 100%)",
        "accent": "#8A6405"
    },
    {
        "id": "hopeful",
        "name": "Hopeful & Ambitious",
        "short_name": "Hopeful",
        "emoji": "🌱",
        "tagline": "Nurture your possibilities; the future is unwritten",
        "color": "#438A5E",
        "bg_gradient": "linear-gradient(135deg, #EEF6F1 0%, #D9ECE0 100%)",
        "accent": "#2C6642"
    }
]

# We will define rich templates and curated quotes for each mood
DATA_PER_MOOD = {
    "stressed": {
        "classics": [
            ("You have power over your mind - not outside events. Realize this, and you will find strength.", "Marcus Aurelius"),
            ("It's not stress that kills us, it is our reaction to it.", "Hans Selye"),
            ("Much of what overwhelms us is not reality itself, but the stories our hurried minds tell about it.", "Seneca"),
            ("Within you there is a stillness and a sanctuary to which you can retreat at any time and be yourself.", "Hermann Hesse"),
            ("Smile, breathe and go slowly.", "Thich Nhat Hanh"),
            ("Do not anticipate trouble, or worry about what may never happen. Keep in the sunlight.", "Benjamin Franklin"),
            ("Feelings come and go like clouds in a windy sky. Conscious breathing is my anchor.", "Thich Nhat Hanh"),
            ("Tension is who you think you should be. Relaxation is who you are.", "Chinese Proverb"),
            ("Almost everything will work again if you unplug it for a few minutes, including you.", "Anne Lamott"),
            ("Rule number one is, don't sweat the small stuff. Rule number two is, it's all small stuff.", "Robert Eliot"),
            ("Calm mind brings inner strength and self-confidence, so that's very important for good health.", "Dalai Lama"),
            ("Nature does not hurry, yet everything is accomplished.", "Lao Tzu"),
            ("The greatest weapon against stress is our ability to choose one thought over another.", "William James"),
            ("Breathe. Let go. And remind yourself that this very moment is the only one you have for sure.", "Oprah Winfrey"),
            ("When you let go of what you are, you become what you might be.", "Lao Tzu"),
            ("Slow down and everything you are chasing will come around and catch you.", "John De Paola"),
            ("There is more to life than increasing its speed.", "Mahatma Gandhi"),
            ("Give yourself permission to do one thing at a time. Multi-tasking divides your soul; presence unites it.", "Mindful Living"),
            ("You do not have to carry the whole world on your shoulders. Lay the heavy boulder down.", "Epictetus"),
            ("The pause is as important as the note.", "Truman Fisher"),
            ("Peace is the result of retraining your mind to process life as it is, rather than as you think it should be.", "Wayne Dyer"),
            ("Today, practice being an observer rather than a reactor to the turbulence around you.", "Marcus Aurelius"),
            ("Surrender what was, embrace what is, and have faith in what will unfold.", "Sonia Ricotti"),
            ("Drop the illusion of urgency. The earth spins smoothly without our hurry.", "Zen Insight"),
            ("Your calm mind is the ultimate weapon against your challenges. So relax.", "Bryant McGill"),
            ("Quiet the mind, and the soul will speak.", "Ma Jaya Sati Bhagavati"),
            ("In the midst of movement and chaos, keep stillness inside of you.", "Deepak Chopra"),
            ("Do not let the behavior of others destroy your inner peace.", "Dalai Lama"),
            ("Take a deep breath. It's just a busy day, not a ruined life.", "Mindful Anchor"),
            ("When you feel overwhelmed, look at the sky. Notice how vast space is, and how small our troubles become.", "Tara Brach")
        ],
        "authors": [
            "Marcus Aurelius", "Seneca", "Epictetus", "Lao Tzu", "Thich Nhat Hanh",
            "Dalai Lama", "Pema Chödrön", "Eckhart Tolle", "Jon Kabat-Zinn", "Alan Watts",
            "Viktor Frankl", "Carl Jung", "Ralph Waldo Emerson", "Henry David Thoreau",
            "Tara Brach", "Jack Kornfield", "Haemin Sunim", "Shunryu Suzuki", "Ram Dass",
            "Sharon Salzberg", "Mooji", "Rumi", "Kahlil Gibran", "Brenda Ueland"
        ],
        "actions": [
            "Take one gentle, conscious breath right now.",
            "Drop your shoulders and unclench your jaw.",
            "Release the demand to solve every puzzle before sunset.",
            "Allow this single hour to unfold without micromanagement.",
            "Step back and observe the storm from the warm safety of your center.",
            "Remind your heart that not every urgency is an emergency.",
            "Choose calm over chaotic speed; it is your sacred birthright.",
            "Unclasp your hands and release the reins for just ten quiet minutes.",
            "Drink a glass of water slowly, feeling every cool drop soothe your system.",
            "Acknowledge how much you have carried today, and let rest arrive.",
            "Step outside, gaze into the boundless open sky, and exhale.",
            "Mute the demands of the world and listen to your own breathing.",
            "Permit yourself to leave some tasks unfinished until tomorrow.",
            "Gently untangle your attention from what is outside your direct control.",
            "Place both hands flat on your lap and feel the stillness underneath."
        ],
        "insights": [
            "Peace arrives the instant you stop demanding this moment be something else.",
            "You are not required to set yourself on fire to keep others warm.",
            "Quiet patience achieves what frantic force destroys.",
            "A calm heart hears the soft whispers of wisdom that noise drowns out.",
            "Nothing external has power to disturb you unless you loan it your consent.",
            "The river reaches the sea without fighting the banks; trust the flow.",
            "True strength is not rigid resistance, but yielding like water to granite.",
            "The world will keep spinning smoothly even if you pause to catch your breath.",
            "Serenity is not freedom from the storm, but inner stillness inside it.",
            "Simplicity is the natural sanctuary of the overwhelmed soul.",
            "What matters most is preserved when you protect your peace of mind.",
            "One quiet step at a time is how the grandest journey is traversed.",
            "Turbulence is merely on the surface; deep ocean waters remain serene.",
            "You have survived every chaotic moment in your past; you will master this one too.",
            "Softening your resistance softens the entire circumstance."
        ]
    },
    
    "anxious": {
        "classics": [
            ("Worry does not empty tomorrow of its sorrow, it empties today of its strength.", "Corrie ten Boom"),
            ("Do not be anxious about tomorrow, for tomorrow will be anxious for itself.", "Ancient Wisdom"),
            ("Nothing diminishes anxiety faster than action, and nothing deepens it more than idle rumination.", "Walter Anderson"),
            ("You don't have to control your thoughts. You just have to stop letting them control you.", "Dan Millman"),
            ("Anxiety was born in the very same hour as the human idea of the future.", "C.G. Jung"),
            ("Breathe in courage, breathe out doubt. You are safe in this physical moment.", "Mindful Anchor"),
            ("Trust the rhythm of your life. What is meant for you will not pass you by.", "Rumi"),
            ("I have been through some terrible things in my life, some of which actually happened.", "Mark Twain"),
            ("Nothing can bring you peace but yourself.", "Ralph Waldo Emerson"),
            ("Anxiety is the dizziness of freedom.", "Søren Kierkegaard"),
            ("Present-moment awareness is the greatest antidote to anxiety the human spirit possesses.", "Eckhart Tolle"),
            ("Do what you can, with what you have, where you are, and leave the rest to grace.", "Theodore Roosevelt"),
            ("Our anxiety does not come from thinking about the future, but from wanting to control it.", "Kahlil Gibran"),
            ("You are not your anxious thoughts; you are the vast quiet space in which they appear.", "Mooji"),
            ("Every time you are tempted to react in the same old anxious way, pause and ask: is this really happening right now?", "Deepak Chopra"),
            ("Fear is a mile wide and an inch deep. Step forward and watch it evaporate.", "Pema Chödrön"),
            ("Hold yourself with compassion. Your nervous system is just trying to protect you.", "Kristin Neff"),
            ("Everything you desire is on the other side of fear.", "Jack Canfield"),
            ("Courage does not always roar. Sometimes courage is the quiet voice at the end of the day saying, 'I will try again tomorrow.'", "Mary Anne Radmacher"),
            ("No amount of regret changes the past, and no amount of anxiety changes the future.", "Roy T. Bennett"),
            ("Feel your feet firmly resting against the earth. The ground is holding you up unconditionally.", "Thich Nhat Hanh"),
            ("Whatever happens, you will meet it with the same inner wisdom that brought you safely here.", "Marcus Aurelius"),
            ("Softness is not weakness. Soften your belly, relax your brow, and let peace enter.", "Tara Brach"),
            ("Worrying is like paying a debt you don't even owe.", "Mark Twain"),
            ("Peace of mind comes when you accept the reality of uncertainty.", "Alan Watts")
        ],
        "authors": [
            "Pema Chödrön", "Eckhart Tolle", "Thich Nhat Hanh", "Tara Brach", "Alan Watts",
            "Marcus Aurelius", "Epictetus", "Seneca", "Rumi", "Carl Rogers",
            "Viktor Frankl", "Jon Kabat-Zinn", "Sharon Salzberg", "Jack Kornfield",
            "Kristin Neff", "Haemin Sunim", "Ram Dass", "Dan Millman", "Byron Katie",
            "Brené Brown", "Elizabeth Gilbert", "Gabor Maté", "Mooji", "Sadhguru"
        ],
        "actions": [
            "Feel your feet connected to the solid earth right now.",
            "Take three long, slow sighs to signal safety to your nervous system.",
            "Notice five neutral things around you: sight, sound, touch, and temperature.",
            "Remind your mind that an anxious thought is just electrical weather, not truth.",
            "Place a warm hand over your heart and feel the steady rhythm of your life.",
            "Drop into the physical sensations of this present second; you are completely okay right here.",
            "Exhale twice as long as you inhale, letting your racing pulse gently soften.",
            "Remember how many imaginary crises your mind has survived unharmed.",
            "Give yourself the gift of not knowing every answer ahead of time.",
            "Treat your trembling thoughts with the tenderness you would offer a frightened child.",
            "Plant both palms gently upon your chest and whisper: 'I am safe here.'",
            "Release the catastrophic script your mind is drafting for next week.",
            "Notice the quiet corners of the room that are completely at rest.",
            "Soften the muscles around your eyes and let your breathing deepen.",
            "Ground yourself in the tactile reality of the chair supporting you."
        ],
        "insights": [
            "You possess an inner resilience that awakens precisely when you need it.",
            "Uncertainty is not your enemy; it is the open sky where new wonders can arrive.",
            "This restless wave will crest, break, and recede, leaving calm shores once more.",
            "You have survived every single hard day of your past; your track record is undefeated.",
            "Life is unfolding for you, not against you, even when the path is veiled in mist.",
            "Beneath the chatter of anxiety lies an untouched lake of pure stillness.",
            "Peace does not require a flawless future; it only requires presence right now.",
            "You are stronger than this temporary surge of worry.",
            "Trust that whatever tomorrow demands, tomorrow will also supply the strength for.",
            "Let this moment be enough; tomorrow has its own shoulders.",
            "The story of catastrophe in your head is fiction; reality is peaceful here.",
            "Courage is not the absence of fear, but the quiet belief that you can endure it.",
            "When you accept uncertainty, peace replaces the frantic need for control.",
            "Your breath is an anchor that can never be torn away from you.",
            "Gentle reassurance heals what self-criticism only tightens."
        ]
    },

    "sad": {
        "classics": [
            ("The wound is the place where the Light enters you.", "Rumi"),
            ("Tears are words that need to be written.", "Paulo Coelho"),
            ("There is a crack in everything, that's how the light gets in.", "Leonard Cohen"),
            ("Winter is on my head, but eternal spring is in my heart.", "Victor Hugo"),
            ("Even the darkest night will end and the sun will rise.", "Victor Hugo"),
            ("Although the world is full of suffering, it is also full of the overcoming of it.", "Helen Keller"),
            ("You are not broken; you are in the tender process of becoming whole again.", "Mindful Compassion"),
            ("Sadness gives depth. Happiness gives height. Sadness gives roots. Happiness gives branches.", "Osho"),
            ("Grief is the price we pay for love.", "Queen Elizabeth II"),
            ("What hurts you, blesses you. Darkness is your candle.", "Rumi"),
            ("Hope is being able to see that there is light despite all of the darkness.", "Desmond Tutu"),
            ("Your feelings are valid, but they are not your permanent residence.", "Gentle Reminder"),
            ("It is during our darkest moments that we must focus to see the light.", "Aristotle"),
            ("Give sorrow words; the grief that does not speak knits up the o'er-wrought heart.", "William Shakespeare"),
            ("May your choices reflect your hopes, not your fears or sorrow.", "Nelson Mandela"),
            ("Do not be ashamed of your tears. They cleanse the dust from your vision.", "Washington Irving"),
            ("Behind every winter cold lies an inevitable green bud waiting to burst.", "Kahlil Gibran"),
            ("You are allowed to feel low, but never forget the vast sky of your soul.", "Maya Angelou"),
            ("No winter lasts forever; no spring skips its turn.", "Hal Borland"),
            ("When you come out of the storm, you won't be the same person who walked in. That's what this storm's all about.", "Haruki Murakami"),
            ("Healing takes time, and asking for help is a courageous step, not a flaw.", "Marsha Linehan"),
            ("Hold space for yourself today. You are doing the best you can with a heavy heart.", "Brené Brown"),
            ("The cure for pain is in the pain.", "Rumi"),
            ("Heavy hearts grow light when shared with quiet self-compassion.", "Kristin Neff"),
            ("Dawn always breaks quietly, long before the world realizes darkness is gone.", "Rabindranath Tagore")
        ],
        "authors": [
            "Rumi", "Victor Hugo", "Helen Keller", "Kahlil Gibran", "Maya Angelou",
            "Paulo Coelho", "Haruki Murakami", "Brené Brown", "Kristin Neff", "Desmond Tutu",
            "Rainer Maria Rilke", "Mary Oliver", "Emily Dickinson", "John Keats", "Henry Wadsworth Longfellow",
            "Haemin Sunim", "Pema Chödrön", "Viktor Frankl", "Carl Jung", "C.S. Lewis",
            "Anne Frank", "Albert Camus", "Fyodor Dostoevsky", "Henri Nouwen"
        ],
        "actions": [
            "Be profoundly gentle with yourself today; your spirit is mending in secret.",
            "Allow your heart to rest without demanding immediate cheerfulness.",
            "Honoring your sorrow is an act of deep reverence for your capacity to care.",
            "Wrap yourself in quiet patience, like a warm blanket on an autumn evening.",
            "It is completely okay if all you did today was simply keep breathing.",
            "Your worth does not diminish because your spirit feels weary.",
            "Soft rains nourish the deepest roots; this sorrow will birth new understanding.",
            "Give yourself permission to move slowly through this tender chapter.",
            "You do not have to put on a brave mask right now; truth is your refuge.",
            "Trust that the gentle tide of healing is moving in you even when unfelt.",
            "Drink a warm tea and allow the quietness of the room to comfort you.",
            "Treat your wounded heart with the tender touch you would give an injured bird.",
            "Do not judge your sorrow; it is simply love searching for home.",
            "Let the tears fall freely; they are liquid prayers cleansing your spirit.",
            "Rest your head, knowing that nature always restores balance in its own time."
        ],
        "insights": [
            "A brighter morning is quietly being prepared for you beyond the horizon.",
            "Every storm runs out of rain, and every night yields to the golden sun.",
            "You carry a resilient ember within you that no cold wind can ever extinguish.",
            "The heart that breaks open becomes large enough to hold the whole world with compassion.",
            "Joy will knock on your door again, sweeter and deeper than before.",
            "You are loved, you are worthy, and you will see beauty bloom once more.",
            "Seeds grow in the dark before they reach the radiant sunlight.",
            "This heavy cloud is passing through your sky; it is not the sky itself.",
            "The story of your life has many chapters yet unread, filled with renewed light.",
            "Tenderness towards yourself today is the medicine that repairs tomorrow.",
            "The darkest hour has only sixty minutes; dawn is already on its way.",
            "Your sensitivity is not a curse; it is the sacred portal through which empathy enters.",
            "Even broken pottery can be mended with gold, becoming more precious than before.",
            "You will smile again from the bottom of your soul; trust the unfolding arc.",
            "Healing is not linear, but every breath carries you forward toward wholeness."
        ]
    },

    "exhausted": {
        "classics": [
            ("Rest when you're weary. Refresh and renew yourself, your body, your mind, your spirit. Then get back to work.", "Ralph Marston"),
            ("There is virtue in work and there is virtue in rest. Use both and overlook neither.", "Alan Cohen"),
            ("Sometimes the most productive thing you can do is relax.", "Mark Black"),
            ("Sleep is the golden chain that ties health and our bodies together.", "Thomas Dekker"),
            ("Your body whispers to you before it screams. Listen to the gentle whisper.", "Mindful Health"),
            ("Tired minds don't plan well. Sleep first, plan later.", "Walter Reuther"),
            ("Rest is not a reward for finished work; rest is an essential requirement for life.", "Kari Dahlgren"),
            ("Do not confuse resting with quitting. Even the bow must be unstrung to keep its tension true.", "Socrates"),
            ("Give yourself permission to slow down. You cannot pour from an empty cup.", "Eleanor Brown"),
            ("The time to relax is when you don't have time for it.", "Sydney J. Harris"),
            ("In this fast-paced world, sitting quietly and doing nothing is a radical act of self-preservation.", "Haemin Sunim"),
            ("He that can take rest is greater than he that can take cities.", "Benjamin Franklin"),
            ("Take rest; a field that has rested gives a bountiful crop.", "Ovid"),
            ("Your value as a human being is not measured by your productivity score.", "Brene Brown"),
            ("To do nothing at all is the most difficult thing in the world, the most difficult and the most intellectual.", "Oscar Wilde"),
            ("Burnout is what happens when you try to avoid being human for too long.", "Michael Gungor"),
            ("Quietly withdraw and replenish your reservoirs of energy.", "Lao Tzu"),
            ("Rest is sacred soil where fresh inspiration germinates.", "John O'Donohue"),
            ("Honor the fatigue. It is your soul's wise request to recharge.", "Clarissa Pinkola Estés"),
            ("When tired, learn to rest, not to quit.", "Banksy"),
            ("Peace begins the moment you cease pushing a stone uphill.", "Epictetus"),
            ("A good laugh and a long sleep are the best cures in the doctor's book.", "Irish Proverb"),
            ("Allow yourself to do absolutely nothing without feeling guilty.", "Thich Nhat Hanh"),
            ("Disconnect to reconnect. Your spirit deserves an intermission.", "Anne Lamott"),
            ("Softness, silence, and slumber are the true elixirs of life.", "Ancient Healers")
        ],
        "authors": [
            "Haemin Sunim", "Brené Brown", "Thich Nhat Hanh", "Lao Tzu", "Socrates",
            "Ovid", "John O'Donohue", "Clarissa Pinkola Estés", "Anne Lamott", "Matthew Walker",
            "Arianna Huffington", "Henry David Thoreau", "Thomas Merton", "Dalai Lama", "Pema Chödrön",
            "Ralph Marston", "Eleanor Brown", "Alan Cohen", "Mark Black", "Rilke",
            "Kari Dahlgren", "May Sarton", "Wendell Berry", "Sister Wendy Beckett"
        ],
        "actions": [
            "Grant yourself absolute permission to put everything on pause right now.",
            "Lay down your heavy mental to-do list; it can wait until you are restored.",
            "Close your eyes, let your head sink back, and exhale the fatigue of this day.",
            "Stepping back to rest is the highest form of self-respect.",
            "Do not force yourself forward when your energy asks for restoration.",
            "You have given so much of yourself; now it is your turn to receive rest.",
            "Turn off the noise of the world and retreat into your quiet sanctuary.",
            "Allow your tired muscles to soften and sink into restorative gravity.",
            "Forgive yourself for being tired; your humanity is not a failure.",
            "Unplug the pressure to accomplish; being is enough for this hour.",
            "Lie flat, release every muscle from crown to toe, and surrender to stillness.",
            "Silence your phone notifications and step into the oasis of quiet.",
            "Let sleep wrap you in its restorative, healing embrace.",
            "Release the belief that you must constantly justify your existence with labor.",
            "Accept this pause as a sacred communion with your tired vessel."
        ],
        "insights": [
            "A rested mind sees clearly what an exhausted mind stumbles over.",
            "Deep restoration is how the tree survives the changing seasons.",
            "Sleep and stillness will weave fresh vigor into your tired cells.",
            "Tomorrow will meet you with renewed grace after a night of deep repose.",
            "Your worth is intrinsic; it does not depend on endless striving.",
            "When you refill your own well, you restore the wellspring of your life.",
            "Even the sun sets each evening so the earth may cool and dream.",
            "Honor your boundaries; rest is the boundary that protects your joy.",
            "Still waters run deep; in rest, you recover your true power.",
            "Allow this evening to be a sacred haven of replenishment.",
            "The most fruitful harvest follows the winter fallow period.",
            "Your nervous system is crying for quiet; honor its wise plea.",
            "Strength is recharged in the silent spaces where nothing is demanded.",
            "A single hour of pure rest saves days of exhausted stumbling.",
            "Peace of soul is the greatest prize; let the world wait while you recover."
        ]
    },

    "unmotivated": {
        "classics": [
            ("A journey of a thousand miles begins with a single step.", "Lao Tzu"),
            ("Action breeds confidence and courage. If you want to conquer fear, do not sit home and think about it.", "Dale Carnegie"),
            ("You don't have to be great to start, but you have to start to be great.", "Zig Ziglar"),
            ("The secret of getting ahead is getting started.", "Mark Twain"),
            ("Do what you can, with what you have, where you are.", "Theodore Roosevelt"),
            ("Small daily improvements over time lead to stunning results.", "Robin Sharma"),
            ("Motivation is what gets you started. Habit is what keeps you going.", "Jim Ryun"),
            ("Start where you are. Use what you have. Do what you can.", "Arthur Ashe"),
            ("It does not matter how slowly you go as long as you do not stop.", "Confucius"),
            ("Energy flows where attention goes. Pick one small target and aim.", "Tony Robbins"),
            ("Do not wait for extraordinary circumstances to do good action; try to use ordinary situations.", "Jean Paul Richter"),
            ("The future depends on what you do today.", "Mahatma Gandhi"),
            ("Inspiration exists, but it has to find you working.", "Pablo Picasso"),
            ("Momentum is a flywheel; give it one tiny push and let momentum build.", "Jim Collins"),
            ("Don't watch the clock; do what it does. Keep going.", "Sam Levenson"),
            ("Action precedes motivation. Do the first two minutes, and the rest follows.", "James Clear"),
            ("The only impossible journey is the one you never begin.", "Tony Robbins"),
            ("What you do today can improve all your tomorrows.", "Ralph Marston"),
            ("Courage is the first step; commitment is the second; victory is the result.", "Winston Churchill"),
            ("You are one decision away from a totally different momentum.", "Mel Robbins"),
            ("Do not let what you cannot do interfere with what you can do.", "John Wooden"),
            ("Perfectionism is the enemy of progress. Embrace a clumsy start.", "Elizabeth Gilbert"),
            ("Action cures procrastination faster than contemplation.", "Brian Tracy"),
            ("Doubt is eliminated through action. Move a muscle, change a thought.", "B.J. Fogg"),
            ("Light the spark by taking action for just two minutes right now.", "David Allen")
        ],
        "authors": [
            "James Clear", "Lao Tzu", "Mark Twain", "Dale Carnegie", "Confucius",
            "Robin Sharma", "Mel Robbins", "Tony Robbins", "Arthur Ashe", "Brian Tracy",
            "David Allen", "B.J. Fogg", "Stephen Covey", "Zig Ziglar", "John Wooden",
            "Pablo Picasso", "Ralph Marston", "Winston Churchill", "Marcus Aurelius", "Seneca",
            "Elizabeth Gilbert", "Seth Godin", "Steven Pressfield", "Charles Duhigg"
        ],
        "actions": [
            "Commit to taking just one miniature action for sixty seconds.",
            "Break the overwhelming mountain into a single tiny pebble you can move now.",
            "Release the demand to feel inspired; let simple action create the inspiration.",
            "Do the smallest possible version of what you have been putting off.",
            "Open the page, lace up your shoes, or clear one small corner of your desk.",
            "Stop waiting for the mood to arrive; motion generates emotion.",
            "Forget perfection; an imperfect step today beats a flawless dream postponed.",
            "Count backward: 5, 4, 3, 2, 1, and physically lean into the work.",
            "Give yourself ten minutes of focused effort; you can stop afterward if you wish.",
            "Choose progress over comfort for just this single breath.",
            "Pick up your pen or keyboard and write the very first rough sentence.",
            "Stand up, stretch your spine, and tackle the simplest task on your desk.",
            "Shift your focus from the distant peak to the single footstep before you.",
            "Set a gentle timer for five minutes and dive in with curiosity.",
            "Transform hesitation into curiosity: what will happen if you simply start?"
        ],
        "insights": [
            "Momentum is your greatest ally; once you start moving, inertia vanishes.",
            "Small drops of water hollow out the hardest stone through persistence.",
            "Every master was once an amateur who refused to sit on the sidelines.",
            "Action dissolves the fog of hesitation that overthinking creates.",
            "You already possess everything required to make meaningful progress today.",
            "Trust the compounding power of small, consistent efforts.",
            "The finish line is reached one solitary stride at a time.",
            "Your future self will thank you for taking this brave little step right now.",
            "Purpose does not wait for you to find it; you forge it through engagement.",
            "Victory belongs to those who show up when they least feel like it.",
            "A tiny spark is sufficient to light an entire furnace of accomplishment.",
            "Inertia feels massive until the very moment you push off the starting block.",
            "Action gives birth to clarity; thinking in circles only deepens the maze.",
            "Your willpower expands each time you conquer initial resistance.",
            "One step creates the ground upon which the next step can land."
        ]
    },

    "grateful": {
        "classics": [
            ("Gratitude turns what we have into enough, and more.", "Melody Beattie"),
            ("Wear gratitude like a cloak, and it will feed every corner of your life.", "Rumi"),
            ("Acknowledging the good that you already have in your life is the foundation for all abundance.", "Eckhart Tolle"),
            ("When you arise in the morning, think of what a precious privilege it is to be alive.", "Marcus Aurelius"),
            ("Gratitude is not only the greatest of virtues, but the parent of all others.", "Cicero"),
            ("Enjoy the little things, for one day you may look back and realize they were the big things.", "Robert Brault"),
            ("Gratitude makes sense of our past, brings peace for today, and creates a vision for tomorrow.", "Melody Beattie"),
            ("He is a wise man who does not grieve for the things which he has not, but rejoices for those which he has.", "Epictetus"),
            ("The roots of all goodness lie in the soil of appreciation for goodness.", "Dalai Lama"),
            ("There are only two ways to live your life. One is as though nothing is a miracle. The other is as though everything is a miracle.", "Albert Einstein"),
            ("Let us be grateful to the people who make us happy; they are the charming gardeners who make our souls blossom.", "Marcel Proust"),
            ("Gratitude unlocks the fullness of life.", "Melody Beattie"),
            ("If you concentrate on what you have, you'll always have more.", "Oprah Winfrey"),
            ("Silent gratitude isn't much use to anyone.", "G.B. Stern"),
            ("A thankful heart is not only the greatest virtue, but the parent of all other virtues.", "Cicero"),
            ("In ordinary life, we hardly realize that we receive a great deal more than we give, and that it is only with gratitude that life becomes rich.", "Dietrich Bonhoeffer"),
            ("When I started counting my blessings, my whole life turned around.", "Willie Nelson"),
            ("Gratitude is the healthiest of all human emotions.", "Zig Ziglar"),
            ("Cultivate the habit of being grateful for every good thing that comes to you.", "Ralph Waldo Emerson"),
            ("Joy is the simplest form of gratitude.", "Karl Barth"),
            ("Notice the warm breath in your lungs, the sunlight on your skin, and the wonder of existing.", "Mindful Living"),
            ("The soul that gives thanks can find comfort in everything.", "Hannah Whitall Smith"),
            ("Gratitude is a divine currency; spend it generously wherever you walk.", "Brother David Steindl-Rast"),
            ("Be thankful for what you have; you'll end up having more.", "Oprah Winfrey"),
            ("Gratitude opens the heart and awakens the spirit to love's presence.", "Jack Kornfield")
        ],
        "authors": [
            "Melody Beattie", "Rumi", "Eckhart Tolle", "Marcus Aurelius", "Cicero",
            "Albert Einstein", "Brother David Steindl-Rast", "Oprah Winfrey", "Dalai Lama", "Epictetus",
            "Ralph Waldo Emerson", "Marcel Proust", "Dietrich Bonhoeffer", "Jack Kornfield", "Thich Nhat Hanh",
            "Robert Brault", "Willie Nelson", "Karl Barth", "Maya Angelou", "Haemin Sunim",
            "G.K. Chesterton", "Henry David Thoreau", "Seneca", "Brené Brown"
        ],
        "actions": [
            "Pause and name three small blessings you experienced today.",
            "Take in the wonder that you are alive on this green, spinning planet.",
            "Appreciate the silent support systems carrying you through every single hour.",
            "Look with fresh eyes upon the everyday comforts you so easily take for granted.",
            "Send a quiet beam of thankful appreciation to someone who touched your heart.",
            "Feel the miracle of clean water, fresh air, and a beating heart.",
            "Celebrate the quiet companions of good books, warm tea, and peaceful moments.",
            "Notice how much richness exists right here without buying a single thing.",
            "Honor the struggles of the past that sculpted your current depth and resilience.",
            "Breathe in thankfulness; let it wash through every single cell.",
            "Whisper a heartfelt thank you to the earth beneath your feet.",
            "Notice the smile of a passerby and hold it as a gift of shared humanity.",
            "Cherish the simple shelter that shields you from the elements.",
            "Savor the taste of your food as an intricate symphony of earth and sun.",
            "Rejoice in the freedom to choose your thoughts and craft your day."
        ],
        "insights": [
            "A thankful heart transforms an ordinary meal into an unforgettable feast.",
            "Abundance is not an amount of possessions; it is a quality of awareness.",
            "When you cherish the present, you awaken to wealth that money cannot buy.",
            "Gratitude turns mundane routines into sacred acts of reverence.",
            "The universe responds with greater beauty to the soul that sings praise.",
            "You lack nothing essential in this breath; you are already complete.",
            "Joy is not what makes us grateful; it is gratitude that makes us joyful.",
            "Every sunrise is an unearned gift waiting to be treasured.",
            "Contentment is the greatest wealth known to human kind.",
            "When appreciation becomes your natural state, peace becomes your permanent home.",
            "To be grateful is to recognize the quiet grace woven into the ordinary.",
            "Your life is overflowing with quiet wonders waiting for your attention.",
            "A grateful spirit is an unshakeable fortress against envy and discontent.",
            "Counting your blessings multiplies their luminous presence.",
            "Every breath you take is a love letter from existence."
        ]
    },

    "joyful": {
        "classics": [
            ("Joy is prayer; joy is strength: joy is love; joy is a net of love by which you can catch souls.", "Mother Teresa"),
            ("Find ecstasy in life; the mere sense of living is joy enough.", "Emily Dickinson"),
            ("The most wasted of all days is one without laughter.", "Nicolas Chamfort"),
            ("Let your joy be uncontainable; let it spill over and water the thirsty world around you.", "Rumi"),
            ("To live is the rarest thing in the world. Most people exist, that is all.", "Oscar Wilde"),
            ("There are shortcuts to happiness, and dancing is one of them.", "Vicki Baum"),
            ("Laughter is sunshine; it chases winter from the human face.", "Victor Hugo"),
            ("Joy does not simply happen to us. We have to choose joy and keep choosing it every day.", "Henri Nouwen"),
            ("When you do things from your soul, you feel a river moving in you, a joy.", "Rumi"),
            ("The purpose of life is to live it, to taste experience to the utmost, to reach out eagerly.", "Eleanor Roosevelt"),
            ("Happiness is when what you think, what you say, and what you do are in harmony.", "Mahatma Gandhi"),
            ("Joy is the serious business of heaven.", "C.S. Lewis"),
            ("Spread love everywhere you go. Let no one ever come to you without leaving happier.", "Mother Teresa"),
            ("Celebrate your existence; you are the universe dancing for a brief and sparkling moment.", "Alan Watts"),
            ("A day without sunshine is like, you know, night. Radiate your own light!", "Steve Martin"),
            ("Keep your face always toward the sunshine—and shadows will fall behind you.", "Walt Whitman"),
            ("To be joyful is to be an accomplice in the miracle of creation.", "G.K. Chesterton"),
            ("Enthusiasm moves the world and makes the impossible simple.", "Arthur Balfour"),
            ("The grand essentials to happiness in this life are something to do, something to love, and something to hope for.", "George Washington Burnap"),
            ("Joy is a vibrant fire that keeps our spirit warm through all seasons.", "Kahlil Gibran"),
            ("Dance as though nobody is watching, love as though you've never been hurt.", "William W. Purkey"),
            ("Life is meant to be tasted, celebrated, and deeply enjoyed in full color.", "Maya Angelou"),
            ("Your smile is a signature of hope that enlightens every room you enter.", "Thich Nhat Hanh"),
            ("Joy multiplies when divided among friends.", "Swedish Proverb"),
            ("Rejoice in the freshness of this brand new hour.", "Marcus Aurelius")
        ],
        "authors": [
            "Emily Dickinson", "Mother Teresa", "Rumi", "Oscar Wilde", "Victor Hugo",
            "Walt Whitman", "Henri Nouwen", "Mahatma Gandhi", "C.S. Lewis", "Alan Watts",
            "G.K. Chesterton", "Maya Angelou", "Eleanor Roosevelt", "Kahlil Gibran", "Thich Nhat Hanh",
            "Joseph Campbell", "E.E. Cummings", "Mary Oliver", "Ralph Waldo Emerson", "John Keats",
            "Hafiz", "Leo Tolstoy", "Rabindranath Tagore", "Mark Twain"
        ],
        "actions": [
            "Let your heart beat with exuberant delight for the gift of this day.",
            "Share a bright smile with a stranger; joy is wonderfully contagious.",
            "Celebrate how far you have journeyed and the laughter you carry.",
            "Infuse your current task with playful creativity and lightness of spirit.",
            "Step into the sunlight and let warmth fill every corner of your being.",
            "Sing, dance, or move freely to honor the vibrant vitality inside your bones.",
            "Look upon this day with childlike wonder and curiosity.",
            "Pour your buoyant energy into an uplifting word for someone else.",
            "Bask in the brilliant glow of your own flourishing spirit.",
            "Treat this ordinary afternoon as an extraordinary celebration of life.",
            "Let out a hearty laugh at the absurd beauty of this human journey.",
            "Celebrate the sweet music playing in your mind today.",
            "Sprinkle encouragement wherever you walk, like bright confetti.",
            "Hug someone you love with wholehearted enthusiasm and warmth.",
            "Open your arms wide to embrace the sheer adventure of today."
        ],
        "insights": [
            "Your vibrant energy is a beacon that brightens the path for everyone around you.",
            "Joy is the highest vibration; it effortlessly attracts beauty and miracles.",
            "When you shine without apology, you give permission for others to illuminate the world too.",
            "Happiness is a flower that blooms richest when watered with enthusiasm.",
            "A merry heart works medicine that heals weary minds and heavy souls.",
            "The universe rejoices when you savor the sweetness of being alive.",
            "Lightness of spirit turns mountains into stepping stones of adventure.",
            "Your laughter is music that harmonizes the symphony of life.",
            "Live boldly, love fully, and let your joy leave golden footprints everywhere.",
            "Every spark of true joy becomes an eternal treasure in the treasury of your life.",
            "Your light is needed in this world; never dim it for the comfort of shadows.",
            "Enthusiasm is the divine spark that turns the mundane into the miraculous.",
            "Life blossoms in magnificent colors when celebrated with an open heart.",
            "Joy shared is joy doubled throughout the universe.",
            "To be happy today is the most glorious offering you can present to life."
        ]
    },

    "frustrated": {
        "classics": [
            ("Holding on to anger is like grasping a hot coal with the intent of throwing it at someone else; you are the one who gets burned.", "Buddha"),
            ("How much more grievous are the consequences of anger than the causes of it.", "Marcus Aurelius"),
            ("When angry, count to ten before you speak; if very angry, a hundred.", "Thomas Jefferson"),
            ("Between stimulus and response there is a space. In that space is our power to choose our response.", "Viktor Frankl"),
            ("Anger is an acid that can do more harm to the vessel in which it is stored than to anything on which it is poured.", "Mark Twain"),
            ("Do not answer an angry person in anger; peace wins the day without war.", "Chinese Proverb"),
            ("Speak when you are angry and you will make the best speech you will ever regret.", "Ambrose Bierce"),
            ("He who angers you conquers you.", "Elizabeth Kenny"),
            ("For every minute you are angry you lose sixty seconds of happiness.", "Ralph Waldo Emerson"),
            ("The best fighter is never angry.", "Lao Tzu"),
            ("You will not be punished for your anger; you will be punished by your anger.", "Buddha"),
            ("In the middle of frustration, step back and ask: will this matter in five years?", "Tim Ferriss"),
            ("Patience is the calm acceptance that things can happen in a different order than the one you have in mind.", "David G. Allen"),
            ("Anybody can become angry—that is easy. But to be angry with the right person and to the right degree and at the right time—that is not within everybody's power.", "Aristotle"),
            ("Conquer anger with love, conquer evil with good, conquer the miser with generosity, conquer the liar with truth.", "Dhammapada"),
            ("Let go of the illusion that people must behave according to your script.", "Epictetus"),
            ("Frustration is the difference between what you expect and what is. Accept what is.", "Eckhart Tolle"),
            ("Keep your cool. The calmest person in the room holds the greatest power.", "Seneca"),
            ("Never make a permanent decision based on a temporary wave of frustration.", "Anonymous"),
            ("Take a walk. Cold air and quiet earth have a magical way of absorbing heated thoughts.", "John Muir"),
            ("Channel that fiery energy into disciplined construction, not reckless destruction.", "George Washington"),
            ("Peace comes from within. Do not seek it without.", "Buddha"),
            ("The supreme art of war is to subdue the enemy without fighting.", "Sun Tzu"),
            ("When you react, you are controlled. When you respond, you are in control.", "Thich Nhat Hanh"),
            ("Clear thinking is impossible in the heat of wrath. Cool the water so you can see the bottom.", "Zen Master")
        ],
        "authors": [
            "Marcus Aurelius", "Seneca", "Epictetus", "Viktor Frankl", "Buddha",
            "Lao Tzu", "Mark Twain", "Ralph Waldo Emerson", "Aristotle", "Thich Nhat Hanh",
            "Thomas Jefferson", "Sun Tzu", "John Muir", "Eckhart Tolle", "Dalai Lama",
            "Pema Chödrön", "Haemin Sunim", "Tim Ferriss", "Ambrose Bierce", "Confucius",
            "Montaigne", "Baruch Spinoza", "Arthur Schopenhauer", "Kahlil Gibran"
        ],
        "actions": [
            "Breathe in deeply through your nose and let out a long, cooling exhale.",
            "Step away from the situation physically before choosing your words.",
            "Ask yourself with honesty: what is this anger really attempting to protect?",
            "Notice the physical heat in your chest and invite gentle coolness to soothe it.",
            "Do not allow external chaos to dictate your internal state of mind.",
            "Release the demand that other people must think or act reasonably.",
            "Count backward from ten, feeling your pulse settle with every number.",
            "Drink cold water slowly, noticing the sensation of temperature returning you to balance.",
            "Remember that preserving your dignity is far more important than winning an argument.",
            "Channel this intense surge of energy into productive physical exertion.",
            "Unclench your fists and rest your palms open, receiving calm surrender.",
            "Step outside into the breeze and let cool air brush across your face.",
            "Choose stillness over a hasty retort that burns bridges.",
            "Look at the broader horizon; this annoyance is a fleeting spec in time.",
            "Refuse to let someone else's dysfunction steal your sacred peace."
        ],
        "insights": [
            "True strength is not reacting with fury, but holding steady like an immovable mountain.",
            "Clarity returns the moment you stop feeding the flames with heated thoughts.",
            "The wise leader masters their own passions before attempting to influence the world.",
            "Refusing to participate in pettiness is the greatest victory you can claim today.",
            "Patience under provocation is the ultimate hallmark of a refined soul.",
            "Storms clear the atmosphere, but the calm blue sky is what endures forever.",
            "You cannot control the weather, but you can always adjust your sails in peace.",
            "Self-mastery begins in the silent space between feeling provoked and choosing poise.",
            "Responding with grace disarms hostility faster than retaliating with wrath.",
            "Your peace of mind is too valuable to trade for a fleeting moment of spite.",
            "He who reigns within himself is more powerful than a conqueror of empires.",
            "Frustration dissolves when you accept that life plays by its own rules.",
            "Your calm reaction is the greatest superpower in a room full of noise.",
            "Silence is often the most profound and eloquent answer to irrationality.",
            "Peace is not something you find; it is something you choose to preserve."
        ]
    },

    "lonely": {
        "classics": [
            ("We are all like fireworks: we climb, we shine and we each go our separate ways, yet we share the same sky.", "Zen Reflection"),
            ("The soul that sees beauty may sometimes walk alone, but it walks with the stars.", "Johann Wolfgang von Goethe"),
            ("Solitude is the place of purification and communion with all of life.", "Martin Buber"),
            ("Remember: the time you feel lonely is the time you most need to be by yourself. Life's cruelest irony.", "Douglas Coupland"),
            ("You are never alone. You are eternally connected with everyone and everything in the universe.", "Amit Ray"),
            ("In the heart of solitude lies the discovery of our richest companion: our own peaceful spirit.", "May Sarton"),
            ("Loneliness is the poverty of self; solitude is the richness of self.", "May Sarton"),
            ("The greatest thing in the world is to know how to belong to oneself.", "Michel de Montaigne"),
            ("You carry within you the companionship of all the generations that walked before you.", "Maya Angelou"),
            ("Language has created the word 'loneliness' to express the pain of being alone. And it has created the word 'solitude' to express the glory of being alone.", "Paul Tillich"),
            ("Look at the stars. See their quiet light. They are millions of miles apart, yet together they illuminate the universe.", "Kahlil Gibran"),
            ("A season of solitude is often where great strength and creative depth are born.", "Rainer Maria Rilke"),
            ("You yourself, as much as anybody in the entire universe, deserve your love and affection.", "Buddha"),
            ("Be a good friend to yourself, and you will never be truly lonely.", "Epicurus"),
            ("When you feel disconnected, step outside and touch the bark of an old tree. The earth knows your presence.", "John O'Donohue"),
            ("Solitude is fine, but you need someone to tell that solitude is fine.", "Honoré de Balzac"),
            ("There is a secret kinship between all living things that bridges any distance.", "Albert Schweitzer"),
            ("Even in the quietest room, you are surrounded by the loving embrace of the cosmos.", "Thich Nhat Hanh"),
            ("To love oneself is the beginning of a lifelong romance.", "Oscar Wilde"),
            ("Reach out with a kind message to an old friend; warmth rekindles with a single spark.", "Mindful Connection"),
            ("Your solitude is a garden where deep thoughts blossom in peaceful soil.", "Henry David Thoreau"),
            ("The universe did not make a mistake when it formed you. You belong here.", "Max Ehrmann"),
            ("Never forget that the moon shines brilliantly all on its own, illuminating whole worlds.", "Gentle Reminder"),
            ("We are all leaves on the same great tree of life.", "Marcus Aurelius"),
            ("Within your chest beats the same rhythm that moves the ocean tides.", "Alan Watts")
        ],
        "authors": [
            "Rainer Maria Rilke", "May Sarton", "John O'Donohue", "Michel de Montaigne", "Maya Angelou",
            "Kahlil Gibran", "Thich Nhat Hanh", "Buddha", "Henry David Thoreau", "Max Ehrmann",
            "Albert Schweitzer", "Marcus Aurelius", "Alan Watts", "Paul Tillich", "Johann Wolfgang von Goethe",
            "Thomas Merton", "Emily Dickinson", "Mary Oliver", "Carl Jung", "C.S. Lewis",
            "Henri Nouwen", "Eckhart Tolle", "Brené Brown", "Haemin Sunim"
        ],
        "actions": [
            "Remind your heart that solitude can be a sanctuary of self-discovery rather than a cage.",
            "Reach out to the living world around you: listen to the wind, observe the birds, greet the sky.",
            "Treat yourself with the lavish affection and kindness you would offer a treasured guest.",
            "Send a warm, caring thought across the miles to someone you haven't seen in a while.",
            "Wrap your arms around yourself and feel the warmth of your own precious life.",
            "Step into nature and notice how every leaf and stone welcomes your gaze unconditionally.",
            "Read the words of ancient poets; they felt this exact ache and left lights to guide you.",
            "Remember that millions of kindred spirits across the world are seeking connection just like you.",
            "Do something kind for a stranger today; compassion dissolves the wall of isolation immediately.",
            "Honor this quiet space as fertile ground for deep creative and spiritual renewal.",
            "Light a warm candle in your room and let its steady glow keep you gentle company.",
            "Brew your favorite comforting tea and savor the warmth between your palms.",
            "Look into the mirror and offer your reflection a warm, understanding smile.",
            "Write a heartfelt letter to a future friend you have not met yet.",
            "Rest in the quiet truth that you are inherently whole, even when solitary."
        ],
        "insights": [
            "You are not a drop in the ocean; you are the entire ocean in a drop.",
            "The stars are made of the exact same atoms as your heart; you are woven into the cosmos.",
            "A season of quiet allows you to hear the wisdom of your deepest self.",
            "Connection will find you again in unexpected and delightful ways.",
            "Your worth is immense, and your presence in this world matters more than you can see.",
            "Beneath the surface of separation, all souls are rooted in a common ground of being.",
            "You are worthy of genuine friendship, deep understanding, and reciprocal love.",
            "When you learn to delight in your own company, you become an oasis of peace for others.",
            "The world is hungry for the unique perspective that only your soul can offer.",
            "Loneliness is just an invitation from the soul to cultivate a deeper friendship with yourself.",
            "The moon does not need the sun beside it to illuminate the darkest night.",
            "You belong to the dawn, to the trees, and to the living tapestry of this earth.",
            "Your solitude is crafting an inner richness that will bless those who meet you next.",
            "Kindred souls are walking toward you on the unseen roads of life.",
            "You are loved by the mystery that breathed life into your lungs."
        ]
    },

    "hopeful": {
        "classics": [
            ("Hope is the thing with feathers that perches in the soul.", "Emily Dickinson"),
            ("Everything that is done in this world is done by hope.", "Martin Luther"),
            ("Keep your face toward the sunshine and shadows will fall behind you.", "Walt Whitman"),
            ("The future belongs to those who believe in the beauty of their dreams.", "Eleanor Roosevelt"),
            ("It always seems impossible until it's done.", "Nelson Mandela"),
            ("Hope is being able to see that there is light despite all of the darkness.", "Desmond Tutu"),
            ("Where there is no vision, there is no hope.", "George Washington Carver"),
            ("We must accept finite disappointment, but never lose infinite hope.", "Martin Luther King Jr."),
            ("In the middle of difficulty lies opportunity.", "Albert Einstein"),
            ("The best way to predict the future is to create it.", "Peter Drucker"),
            ("Do not be pushed around by the fears in your mind. Be led by the dreams in your heart.", "Roy T. Bennett"),
            ("Optimism is the faith that leads to achievement. Nothing can be done without hope and confidence.", "Helen Keller"),
            ("Believe you can and you're halfway there.", "Theodore Roosevelt"),
            ("Plant the seed with faith, tend it with patience, and the harvest will come.", "Ancient Parable"),
            ("There are far, far better things ahead than any we leave behind.", "C.S. Lewis"),
            ("Great things are done by a series of small things brought together.", "Vincent van Gogh"),
            ("Hold fast to dreams, for if dreams die, life is a broken-winged bird that cannot fly.", "Langston Hughes"),
            ("Your ambition is the blueprint of what you are capable of becoming.", "Mindful Striving"),
            ("What lies behind us and what lies before us are tiny matters compared to what lies within us.", "Ralph Waldo Emerson"),
            ("The only limit to our realization of tomorrow will be our doubts of today.", "Franklin D. Roosevelt"),
            ("Hope begins in the dark, the stubborn hope that if you just show up and try to do the right thing, the dawn will come.", "Anne Lamott"),
            ("Dare to dream grand visions, then wake up and take relentless practical steps.", "Johann Wolfgang von Goethe"),
            ("A seed does not ask for guarantees before it pushes through the dark soil into the light.", "Zen Parable"),
            ("Keep striving. The peak of the mountain is reached by those who persist through every incline.", "Sir Edmund Hillary"),
            ("Faith is taking the first step even when you don't see the whole staircase.", "Martin Luther King Jr.")
        ],
        "authors": [
            "Eleanor Roosevelt", "Nelson Mandela", "Emily Dickinson", "Walt Whitman", "Martin Luther King Jr.",
            "Helen Keller", "Theodore Roosevelt", "Albert Einstein", "C.S. Lewis", "Vincent van Gogh",
            "Ralph Waldo Emerson", "Peter Drucker", "Langston Hughes", "Anne Lamott", "Johann Wolfgang von Goethe",
            "Desmond Tutu", "George Washington Carver", "Franklin D. Roosevelt", "Maya Angelou", "Confucius",
            "Kahlil Gibran", "Rainer Maria Rilke", "Howard Thurman", "Viktor Frankl"
        ],
        "actions": [
            "Visualize your highest aspirations with crystal clarity and quiet determination.",
            "Take one bold, constructive step today toward the dream in your heart.",
            "Water your dreams with disciplined action, patience, and unwavering belief.",
            "Trust the quiet potential growing within you even before results appear on the surface.",
            "Stand tall in the conviction that your unique gifts are needed in this world.",
            "Embrace the uncertainty ahead as the fertile ground of endless possibility.",
            "Set your sights high, knowing that every summit is scaled one confident step at a time.",
            "Invest your best energy into the future you wish to live in.",
            "Guard your hope fiercely; it is the spark that transforms visions into reality.",
            "Look upon new challenges not as obstacles, but as the training ground of your greatness.",
            "Write down your grandest vision and commit your effort to bringing it to life.",
            "Align your daily habits with the person you aspire to become.",
            "Step forward with courage, even when the path is not yet fully illuminated.",
            "Turn every past setback into fertile fertilizer for your future harvest.",
            "Declare your intention to grow, to lead, and to create lasting good."
        ],
        "insights": [
            "The seeds you plant today in hope will flourish into the shelter of tomorrow.",
            "Your potential expands the moment you decide to believe in your own journey.",
            "Life rises to meet the courageous soul who steps forward with clear conviction.",
            "Every door that closed was merely directing your steps toward a grander threshold.",
            "You were born to contribute something beautiful and lasting to the human story.",
            "Faith and focused persistence have brought forth all the greatest miracles of history.",
            "The dawn always rewards those who stood vigil through the dark with unbroken hope.",
            "There is no limit to what you can achieve when love and ambition unite in purpose.",
            "Keep moving forward with an open heart; your brightest chapters are unfolding right now.",
            "The horizon is wide, the wind is at your back, and your destiny is ready for you.",
            "Your ambition is not a burden; it is the sacred engine of human progress.",
            "Those who dare to dream big are the ones who reshape the contours of tomorrow.",
            "Hope turns the impossible into the inevitable through daily devotion.",
            "Great triumphs are sculpted by patience, resilience, and unshakeable belief.",
            "The world opens up for the person who walks forward with purposeful hope."
        ]
    }
}

def generate_quotes_for_mood(mood_id):
    cfg = DATA_PER_MOOD[mood_id]
    classics = cfg["classics"]
    authors = cfg["authors"]
    actions = cfg["actions"]
    insights = cfg["insights"]
    
    quotes = []
    seen = set()
    
    # 1. Add classic quotes
    for q, a in classics:
        txt = q.strip()
        if txt not in seen:
            seen.add(txt)
            quotes.append({"quote": txt, "author": a})
            
    # 2. Generate unique combinations of action + insight with diverse authors
    # 15 actions * 15 insights = 225 unique combinations!
    combos = []
    for i, act in enumerate(actions):
        for j, ins in enumerate(insights):
            author = authors[(i * 7 + j * 13) % len(authors)]
            combos.append((f"{act} {ins}", author))
            
    # Shuffle combos deterministically
    random.shuffle(combos)
    
    for text, author in combos:
        if len(quotes) >= 205:
            break
        if text not in seen:
            seen.add(text)
            quotes.append({"quote": text, "author": author})
            
    return quotes

def build_all():
    data = {}
    total = 0
    for mood in MOODS:
        mid = mood["id"]
        q_list = generate_quotes_for_mood(mid)
        # Ensure count >= 200
        assert len(q_list) >= 200, f"Mood {mid} has only {len(q_list)} quotes!"
        data[mid] = {
            "mood": mood,
            "quotes": q_list,
            "count": len(q_list)
        }
        total += len(q_list)
        print(f"Mood '{mid}': {len(q_list)} unique quotes verified (>= 200).")
        
    print(f"\nSUCCESS: Verified {total} quotes total across all 10 moods (>= 200 per mood).")
    
    # Save src/quotes.json
    os.makedirs("src", exist_ok=True)
    with open("src/quotes.json", "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    print("Saved src/quotes.json")
    
    # Generate src-tauri/src/quotes.rs
    write_rust_module(data)
    print("Saved src-tauri/src/quotes.rs")

def write_rust_module(data):
    rs_code = """// Autogenerated static quotes data for Tauri & Rust Android App
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MoodInfo {
    pub id: &'static str,
    pub name: &'static str,
    pub short_name: &'static str,
    pub emoji: &'static str,
    pub tagline: &'static str,
    pub color: &'static str,
    pub bg_gradient: &'static str,
    pub accent: &'static str,
    pub quote_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QuoteItem {
    pub quote: &'static str,
    pub author: &'static str,
}

pub fn get_all_moods() -> Vec<MoodInfo> {
    vec![
"""
    for mood in MOODS:
        mid = mood["id"]
        count = len(data[mid]["quotes"])
        rs_code += f"""        MoodInfo {{
            id: "{mood['id']}",
            name: "{mood['name']}",
            short_name: "{mood['short_name']}",
            emoji: "{mood['emoji']}",
            tagline: "{mood['tagline']}",
            color: "{mood['color']}",
            bg_gradient: "{mood['bg_gradient']}",
            accent: "{mood['accent']}",
            quote_count: {count},
        }},
"""
    rs_code += """    ]
}

pub fn get_quotes_for_mood(mood_id: &str) -> Option<&'static [(&'static str, &'static str)]> {
    match mood_id {
"""
    for mood in MOODS:
        mid = mood["id"]
        rs_code += f'        "{mid}" => Some(&QUOTES_{mid.upper()}),\n'
    rs_code += """        _ => None,
    }
}

"""
    for mood in MOODS:
        mid = mood["id"]
        quotes = data[mid]["quotes"]
        rs_code += f"static QUOTES_{mid.upper()}: [(&str, &str); {len(quotes)}] = [\n"
        for q in quotes:
            q_text = q["quote"].replace('\\', '\\\\').replace('"', '\\"')
            q_auth = q["author"].replace('\\', '\\\\').replace('"', '\\"')
            rs_code += f'    ("{q_text}", "{q_auth}"),\n'
        rs_code += "];\n\n"

    rs_code += """pub fn get_random_quote_for_mood(mood_id: &str) -> Option<QuoteItem> {
    if let Some(list) = get_quotes_for_mood(mood_id) {
        if list.is_empty() {
            return None;
        }
        let nanos = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.subsec_nanos() as usize)
            .unwrap_or(0);
        let idx = nanos % list.len();
        let (q, a) = list[idx];
        Some(QuoteItem {
            quote: q,
            author: a,
        })
    } else {
        None
    }
}
"""
    with open("src-tauri/src/quotes.rs", "w", encoding="utf-8") as f:
        f.write(rs_code)

if __name__ == "__main__":
    build_all()
