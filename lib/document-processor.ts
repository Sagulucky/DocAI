import { generateText } from 'ai'

export interface DocumentProcessResult {
  summary: string
  keyTakeaways: string[]
  sections: {
    title: string
    simplified: string
  }[]
}

export async function processDocumentWithGPT4(text: string): Promise<DocumentProcessResult> {
  try {
    // Generate summary and key takeaways
    const { text: summaryText } = await generateText({
      model: 'openai/gpt-4o',
      prompt: `You are a legal and government document expert. Your task is to analyze the following government document and provide:

1. A concise 3-4 sentence plain-language summary
2. 3-5 key takeaways in simple terms

Document content:
${text.substring(0, 8000)}

Please format your response as JSON with the following structure:
{
  "summary": "plain language summary here",
  "keyTakeaways": ["takeaway 1", "takeaway 2", "takeaway 3"]
}`,
    })

    // Parse the summary response
    let parsedSummary = { summary: '', keyTakeaways: [] }
    try {
      const jsonMatch = summaryText.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        parsedSummary = JSON.parse(jsonMatch[0])
      }
    } catch (e) {
      parsedSummary = {
        summary: summaryText,
        keyTakeaways: [],
      }
    }

    // Generate section-by-section simplification
    const { text: sectionsText } = await generateText({
      model: 'openai/gpt-4o',
      prompt: `You are a legal and government document expert. The following is a government document. Break it down into 3-4 main sections and provide a plain-language explanation for each.

Document content:
${text.substring(0, 8000)}

Format your response as a JSON array with this structure:
[
  {
    "title": "Section name",
    "simplified": "Plain language explanation of what this section means"
  }
]`,
    })

    let sections = []
    try {
      const jsonMatch = sectionsText.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        sections = JSON.parse(jsonMatch[0])
      }
    } catch (e) {
      sections = []
    }

    return {
      summary: parsedSummary.summary || 'Summary processing completed',
      keyTakeaways: parsedSummary.keyTakeaways || [],
      sections: sections || [],
    }
  } catch (error) {
    console.error('Error processing document:', error)
    throw new Error('Failed to process document')
  }
}

export async function answerQuestionAboutDocument(documentText: string, question: string): Promise<string> {
  try {
    const { text } = await generateText({
      model: 'openai/gpt-4o',
      prompt: `You are a legal and government document expert. A user has asked a question about the following government document. Answer the question in plain, simple language that anyone can understand.

Document:
${documentText.substring(0, 8000)}

Question: ${question}

Provide a clear, direct answer based on the document content. If the answer is not in the document, say so.`,
    })

    return text
  } catch (error) {
    console.error('Error answering question:', error)
    throw new Error('Failed to answer question')
  }
}
