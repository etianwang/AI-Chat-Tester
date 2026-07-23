import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github.css";

export function Markdown({ content }: { content: string }) {
  if (!content) {
    return <span className="text-slate-400">…</span>;
  }

  return (
    <div className="markdown-body prose prose-sm max-w-none prose-headings:scroll-mt-4 prose-p:leading-relaxed prose-pre:bg-slate-900 prose-pre:text-slate-100 prose-pre:px-4 prose-pre:py-3">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
