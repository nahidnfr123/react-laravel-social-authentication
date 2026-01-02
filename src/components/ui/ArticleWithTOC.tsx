import { useEffect, useState } from "react";
import { imageLinkGenerator } from "../../helpers/imageLinkGenerator.ts";
import { ViewReactTextEditor } from "../app/ViewReactTextEditor.tsx";

export default function ArticleWithTOC({
  article,
}: {
  article: {
    show_table_of_content: boolean;
    title: string;
    content: string;
    cover_image?: string;
    excerpt?: string;
  };
}) {
  console.log("👉 ~ ArticleWithTOC ~ article:", article);

  const [headings, setHeadings] = useState<
    { id: string; text: string; level: number }[]
  >([]);

  useEffect(() => {
    // Parse HTML and extract headings
    const parser = new DOMParser();
    const doc = parser.parseFromString(article.content, "text/html");

    const extracted: { id: string; text: string; level: number }[] = [];
    doc.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((el, i) => {
      const id = el.id || `heading-${i}`;
      el.id = id; // inject id into heading
      extracted.push({
        id,
        text: el.textContent || "",
        level: parseInt(el.tagName[1]), // "H2" → 2
      });
    });

    setHeadings(extracted);
  }, [article]);

  return (
    <div className="bg-white p-3">
      {article.cover_image && (
        <img
          src={imageLinkGenerator(article.cover_image) ?? ""}
          alt={article.title}
          className="w-auto max-h-[600px] h-auto mb-4 rounded text-center m-auto"
        />
      )}
      {article.excerpt && (
        <p className="mb-4 text-gray-600">{article.excerpt}</p>
      )}

      {/* <div className="flex gap-6"> */}
      <div className="flex flex-col md:flex-row">
        {/* Sidebar TOC */}
        {headings && headings.length > 0 && article.show_table_of_content && (
          <aside className="md:w-1/3 w-full p-4 mt-10 md:mr-6 rounded-lg md:sticky top-16 h-fit self-start bg-purple-400/10 border border-purple-400/50">
            <h3 className="font-bold mb-2 pb-2 border-b-2 border-purple-400/50">
              Table of Contents
            </h3>
            <ul className="space-y-1">
              {headings.map((h) => (
                <li
                  key={h.id}
                  className={`cursor-pointer !text-gray-700 hover:underline font-semibold`}
                  style={{ marginLeft: `${h.level - 1}rem` }}
                  onClick={() => {
                    const el = document.getElementById(h.id);
                    if (el) {
                      const y =
                        el.getBoundingClientRect().top + window.scrollY - 100;
                      window.scrollTo({ top: y, behavior: "smooth" });
                    }
                  }}
                >
                  {h.text}
                </li>
              ))}
            </ul>
          </aside>
        )}

        <ViewReactTextEditor content={article.content} />
      </div>
    </div>
  );
}
