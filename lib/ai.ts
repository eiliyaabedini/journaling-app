import { generateText, analyzeImage as analyzeImageAPI } from '@fastshot/ai';

export const generateTitle = async (content: string): Promise<string> => {
  try {
    const prompt = `Based on the following journal entry, suggest a poetic, elegant, and evocative title in 2-4 words. The title should capture the essence and mood of the text. Only respond with the title, nothing else.\n\nJournal entry:\n${content.substring(0, 500)}`;

    const result = await generateText({
      prompt,
      maxTokens: 20,
      temperature: 0.8,
    });

    return result.trim() || 'Untitled Entry';
  } catch (error) {
    console.error('Error generating title:', error);
    return 'Untitled Entry';
  }
};

export const analyzeImage = async (imageUri: string): Promise<string> => {
  try {
    const prompt = 'Describe this image in a single, elegant sentence that would fit in an editorial journal. Focus on mood, composition, and aesthetic qualities rather than just listing objects.';

    const result = await analyzeImageAPI({
      imageUrl: imageUri,
      prompt,
    });

    return result.trim() || 'A captured moment.';
  } catch (error) {
    console.error('Error analyzing image:', error);
    return 'A captured moment.';
  }
};
