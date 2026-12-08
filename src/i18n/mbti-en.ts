/**
 * MBTI 测试的英文内容。中文题目与类型数据保留在组件内，英文按 id/type 映射。
 */

export interface QuestionEn {
  text: string;
  optionA: string;
  optionB: string;
}

export const QUESTIONS_EN: Record<number, QuestionEn> = {
  1: { text: 'In social gatherings, you usually:', optionA: 'Talk to many people, including strangers', optionB: 'Have deep conversations with a few people you know' },
  2: { text: 'When you need to recharge, you tend to:', optionA: 'Go out with friends or attend events', optionB: 'Spend time alone or quietly' },
  3: { text: 'In team discussions, you usually:', optionA: 'Speak your ideas before thinking them through', optionB: 'Think before you speak' },
  4: { text: 'The work environment you prefer is:', optionA: 'An open office with frequent interaction', optionB: 'A quiet, independent space with fewer distractions' },
  5: { text: 'On weekends, you prefer to:', optionA: 'Attend parties or social events', optionB: 'Read, watch movies, or do things alone at home' },
  6: { text: 'When meeting new people, you find it:', optionA: 'Easy, and you enjoy meeting new faces', optionB: 'Takes time; you prefer a few close friends' },
  7: { text: 'When expressing opinions, you tend to:', optionA: 'Think while speaking and clarify through discussion', optionB: 'Think it through first to be accurate' },
  8: { text: 'After spending a long time alone, you feel:', optionA: 'Eager to socialize and talk to people', optionB: 'Fulfilled and enjoy the solitude' },
  9: { text: 'You focus more on:', optionA: 'Concrete facts happening now', optionB: 'Future possibilities and potential' },
  10: { text: 'When reading a book, you prefer:', optionA: 'Practical how-to books', optionB: 'Imaginative novels or theory books' },
  11: { text: 'When learning a new skill, you tend to:', optionA: 'Follow the steps one by one', optionB: 'Understand the big picture first, then the details' },
  12: { text: 'You trust more:', optionA: 'Personal experience and practice', optionB: 'Intuition and gut feeling' },
  13: { text: 'When describing something, you usually:', optionA: 'Focus on details and accurate facts', optionB: 'Use metaphors and associations' },
  14: { text: 'When facing a problem, you tend to:', optionA: 'Use methods proven to work', optionB: 'Try new, innovative solutions' },
  15: { text: 'You consider yourself:', optionA: 'A realist with both feet on the ground', optionB: 'An idealist pursuing a vision' },
  16: { text: 'In conversation, you prefer discussing:', optionA: 'Concrete matters and practical topics', optionB: 'Abstract concepts and theories' },
  17: { text: 'When making decisions, you value more:', optionA: 'Logical analysis and objective facts', optionB: 'Personal values and others\u2019 feelings' },
  18: { text: 'When a friend confides a problem, you:', optionA: 'Help analyze it and offer solutions', optionB: 'Show understanding and empathy first' },
  19: { text: 'You think it is more important to:', optionA: 'Be fair and treat everyone equally', optionB: 'Consider individual circumstances and be flexible' },
  20: { text: 'When others criticize you, you care more about:', optionA: 'Whether the criticism is valid', optionB: 'The other person\u2019s attitude and wording' },
  21: { text: 'In an argument, you tend to:', optionA: 'Stick to the correct view even if feelings are hurt', optionB: 'Preserve harmony and avoid conflict' },
  22: { text: 'When evaluating something, you focus more on:', optionA: 'Whether it is reasonable and effective', optionB: 'Its impact on people' },
  23: { text: 'You think you are better at:', optionA: 'Analyzing and solving problems', optionB: 'Understanding and supporting others' },
  24: { text: 'When facing conflict, you believe:', optionA: 'Truth matters more than feelings', optionB: 'People\u2019s feelings matter more than being right' },
  25: { text: 'The lifestyle you prefer is:', optionA: 'Planned and organized', optionB: 'Flexible and spontaneous' },
  26: { text: 'When facing deadlines, you usually:', optionA: 'Finish early and dislike procrastination', optionB: 'Sprint as the deadline approaches' },
  27: { text: 'When traveling, you tend to:', optionA: 'Plan the itinerary in advance', optionB: 'Go with the flow and decide as you go' },
  28: { text: 'Your workspace is usually:', optionA: 'Tidy and organized', optionB: 'A bit messy, but you know where things are' },
  29: { text: 'When making decisions, you tend to:', optionA: 'Decide quickly and execute', optionB: 'Stay open and keep gathering information' },
  30: { text: 'You think rules:', optionA: 'Should be followed to provide order', optionB: 'Can be adapted depending on the situation' },
  31: { text: 'When plans suddenly change, you:', optionA: 'Feel uncomfortable and need to adjust', optionB: 'Accept it easily and adapt' },
  32: { text: 'You enjoy more:', optionA: 'The accomplishment of finishing tasks', optionB: 'The excitement of starting new projects' },
};

export interface TypeInfoEn {
  name: string;
  title: string;
  description: string;
  strengths: string[];
  weaknesses: string[];
  careers: string[];
  celebrities: string[];
}

export const TYPES_EN: Record<string, TypeInfoEn> = {
  INTJ: {
    name: 'Architect',
    title: 'Independent strategist',
    description: 'INTJs are imaginative strategists with ambitious long-term plans. They are independent, driven by knowledge and competence, and skilled at turning theory into actionable plans.',
    strengths: ['Strategic thinking', 'Independent', 'Determined', 'Good at planning', 'Knowledgeable'],
    weaknesses: ['Overconfident', 'Not always tactful', 'Demanding of others', 'Limited emotional expression'],
    careers: ['Scientist', 'Engineer', 'Strategy consultant', 'Investment analyst', 'Software architect'],
    celebrities: ['Elon Musk', 'Mark Zuckerberg', 'Nikola Tesla'],
  },
  INTP: {
    name: 'Logician',
    title: 'Innovative inventor',
    description: 'INTPs are creative logical thinkers with an endless hunger for knowledge. They enjoy analyzing complex problems and pursue theoretical elegance and logical consistency.',
    strengths: ['Strong analysis', 'Open-minded', 'Objective and fair', 'Creative', 'Independent thinker'],
    weaknesses: ['Impractical', 'Weak social skills', 'Easily distracted', 'Overthinks'],
    careers: ['Programmer', 'Mathematician', 'Philosopher', 'Researcher', 'Technical analyst'],
    celebrities: ['Albert Einstein', 'Bill Gates', 'Marie Curie'],
  },
  ENTJ: {
    name: 'Commander',
    title: 'Decisive leader',
    description: 'ENTJs are natural leaders with strong willpower and determination. They organize people and resources toward long-term goals and pursue efficiency and achievement.',
    strengths: ['Strong leadership', 'Confident and decisive', 'Efficient execution', 'Strategic vision', 'Determined'],
    weaknesses: ['Opinionated', 'Impatient', 'Overly assertive', 'Insensitive to emotions'],
    careers: ['CEO', 'Entrepreneur', 'Lawyer', 'Management consultant', 'Politician'],
    celebrities: ['Steve Jobs', 'Gordon Ramsay', 'Margaret Thatcher'],
  },
  ENTP: {
    name: 'Debater',
    title: 'Witty thinker',
    description: 'ENTPs are clever, argumentative thinkers who enjoy intellectual challenges and debate. They are creative, spot new possibilities, and are not afraid to challenge convention.',
    strengths: ['Quick thinking', 'Highly creative', 'Good at debate', 'Adaptable', 'Broad knowledge'],
    weaknesses: ['Argumentative', 'Impatient', 'Not very practical', 'Easily bored'],
    careers: ['Entrepreneur', 'Journalist', 'Lawyer', 'Marketing consultant', 'Product manager'],
    celebrities: ['Thomas Edison', 'Serena Williams', 'Robert Downey Jr.'],
  },
  INFJ: {
    name: 'Advocate',
    title: 'Visionary altruist',
    description: 'INFJs are idealists with deep insight and strong values. They seek a meaningful life and are committed to helping others realize their potential.',
    strengths: ['Insightful', 'Creative', 'Determined', 'Compassionate', 'Purpose-driven'],
    weaknesses: ['Perfectionistic', 'Prone to burnout', 'Avoids conflict', 'Overly sensitive'],
    careers: ['Counselor', 'Writer', 'Human resources', 'Teacher', 'Social worker'],
    celebrities: ['Martin Luther King Jr.', 'Mother Teresa', 'Mahatma Gandhi'],
  },
  INFP: {
    name: 'Mediator',
    title: 'Idealistic healer',
    description: 'INFPs are compassionate idealists who seek inner harmony and authenticity. They have a rich inner world and long to understand others and help them grow.',
    strengths: ['Compassionate', 'Creative', 'Open-minded', 'Passionate and focused', 'Seeks harmony'],
    weaknesses: ['Overly idealistic', 'Impractical', 'Emotional', 'Self-critical'],
    careers: ['Writer', 'Artist', 'Counselor', 'Human resources', 'Social worker'],
    celebrities: ['William Shakespeare', 'John Lennon', 'William Wallace'],
  },
  ENFJ: {
    name: 'Protagonist',
    title: 'Inspiring leader',
    description: 'ENFJs are charismatic and compassionate leaders who inspire others to reach their potential. They care about others\u2019 growth and enjoy helping people achieve their goals.',
    strengths: ['Charismatic leadership', 'Inspiring', 'Empathetic', 'Strong organizer', 'Reliable and responsible'],
    weaknesses: ['Overly idealistic', 'Overly sensitive', 'Self-sacrificing', 'Struggles to decide'],
    careers: ['Teacher', 'Trainer', 'HR director', 'Public relations', 'Sales manager'],
    celebrities: ['Barack Obama', 'Oprah Winfrey', 'Ben Affleck'],
  },
  ENFP: {
    name: 'Campaigner',
    title: 'Enthusiastic creator',
    description: 'ENFPs are enthusiastic idealists full of creativity and curiosity. They spot potential in others and love exploring new possibilities.',
    strengths: ['Enthusiastic', 'Creative', 'Good communicator', 'Adaptable', 'Empathetic'],
    weaknesses: ['Hard to focus', 'Overly idealistic', 'Emotional', 'Dislikes planning'],
    careers: ['Journalist', 'Actor', 'Consultant', 'Creative director', 'Public relations'],
    celebrities: ['Robin Williams', 'Will Smith', 'Ellen DeGeneres'],
  },
  ISTJ: {
    name: 'Logistician',
    title: 'Reliable doer',
    description: 'ISTJs are diligent and reliable traditionalists who value duty and commitment. They work methodically, attend to detail, and are trustworthy team members.',
    strengths: ['Reliable', 'Detail-oriented', 'Patient and focused', 'Honest and upright', 'Strong organizer'],
    weaknesses: ['Opinionated', 'Inflexible', 'Overly serious', 'Limited emotional expression'],
    careers: ['Accountant', 'Project manager', 'Judge', 'Military officer', 'System administrator'],
    celebrities: ['Warren Buffett', 'Angela Merkel', 'George Washington'],
  },
  ISFJ: {
    name: 'Defender',
    title: 'Warm guardian',
    description: 'ISFJs are warm-hearted protectors who are loyal and always willing to help. They value harmonious relationships and quietly give to others.',
    strengths: ['Loyal and reliable', 'Helpful', 'Observant', 'Patient and responsible', 'Practical'],
    weaknesses: ['Too selfless', 'Poor at saying no', 'Resists change', 'Overly modest'],
    careers: ['Nurse', 'Teacher', 'Administrative assistant', 'Social worker', 'Interior designer'],
    celebrities: ['Beyonc\u00e9', 'Catherine, Princess of Wales', 'Wu Zetian'],
  },
  ESTJ: {
    name: 'Executive',
    title: 'Efficient manager',
    description: 'ESTJs are efficient, practical managers who excel at organizing and leading. They value order and tradition and are dependable executors and decision-makers.',
    strengths: ['Strong organizer', 'Responsible', 'Determined', 'Direct and candid', 'Efficient and practical'],
    weaknesses: ['Opinionated', 'Inflexible', 'Overly assertive', 'Insensitive to emotions'],
    careers: ['Business manager', 'Sales manager', 'Judge', 'Finance director', 'Military officer'],
    celebrities: ['Henry Ford', 'Hillary Clinton', 'John D. Rockefeller'],
  },
  ESFJ: {
    name: 'Consul',
    title: 'Enthusiastic host',
    description: 'ESFJs are warm and sociable hosts who care about others\u2019 needs and feelings. They create harmonious social environments and love helping people.',
    strengths: ['Warm and friendly', 'Loyal and reliable', 'Caring', 'Strong organizer', 'Responsible'],
    weaknesses: ['Overly concerned with opinions', 'Poor at handling criticism', 'Too selfless', 'Inflexible'],
    careers: ['Nurse', 'Teacher', 'Human resources', 'Sales', 'Event planner'],
    celebrities: ['Taylor Swift', 'Jennifer Lopez', 'Hugh Jackman'],
  },
  ISTP: {
    name: 'Virtuoso',
    title: 'Flexible artisan',
    description: 'ISTPs are flexible, practical problem-solvers who use their hands and tools to solve real issues. They are calm and rational and enjoy exploring how things work.',
    strengths: ['Flexible and practical', 'Calm and rational', 'Hands-on', 'Good problem-solver', 'Independent'],
    weaknesses: ['Limited emotional expression', 'Avoids commitment', 'Risk-taking', 'Not very sensitive'],
    careers: ['Engineer', 'Technician', 'Pilot', 'Athlete', 'Detective'],
    celebrities: ['Michael Jordan', 'Clint Eastwood', 'Bruce Lee'],
  },
  ISFP: {
    name: 'Adventurer',
    title: 'Gentle artist',
    description: 'ISFPs are gentle, sensitive artists with a strong aesthetic sense and creativity. They value personal ideals and prefer to express themselves through actions.',
    strengths: ['Artistic', 'Kind and gentle', 'Adaptable', 'Observant', 'True to self'],
    weaknesses: ['Overly sensitive', 'Poor at planning', 'Low competitiveness', 'Hard to express'],
    careers: ['Artist', 'Designer', 'Photographer', 'Chef', 'Veterinarian'],
    celebrities: ['Michael Jackson', 'Marilyn Monroe', 'David Bowie'],
  },
  ESTP: {
    name: 'Entrepreneur',
    title: 'Energetic adventurer',
    description: 'ESTPs are energetic people of action who love adventure and excitement. They read situations well, adapt quickly to change, and seize opportunities.',
    strengths: ['Action-oriented', 'Adaptable', 'Practical and flexible', 'Sociable', 'Good negotiator'],
    weaknesses: ['Impatient', 'Risk-taking', 'Poor at planning', 'Can be insensitive'],
    careers: ['Sales', 'Entrepreneur', 'Athlete', 'Actor', 'Emergency responder'],
    celebrities: ['Donald Trump', 'Madonna', 'Jack Nicholson'],
  },
  ESFP: {
    name: 'Entertainer',
    title: 'Enthusiastic entertainer',
    description: 'ESFPs are enthusiastic, lively entertainers who enjoy being the center of attention. They live in the moment and make people around them happy and relaxed.',
    strengths: ['Warm and friendly', 'Full of energy', 'Observant', 'Practical and flexible', 'Helpful'],
    weaknesses: ['Hard to focus', 'Poor at planning', 'Overly sensitive', 'Easily bored'],
    careers: ['Actor', 'Sales', 'Event planner', 'Coach', 'Flight attendant'],
    celebrities: ['Marilyn Monroe', 'Jamie Oliver', 'Adele'],
  },
};
