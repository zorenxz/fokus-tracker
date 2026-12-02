import { useState } from "react";
import { MAX_TAGS_PER_TASK } from "../lib/constants.js";

export function TagInput({ id, tags = [], onChange, allTags = [] }) {
  const [input, setInput] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  const suggestions = allTags
    .filter((t) => !tags.includes(t) && t.toLowerCase().includes(input.toLowerCase()))
    .slice(0, 5);

  function addTag(raw) {
    const cleaned = raw.trim().replace(/^#/, "").replace(/,/g, "");
    if (!cleaned || tags.includes(cleaned) || tags.length >= MAX_TAGS_PER_TASK) return;
    onChange([...tags, cleaned]);
    setInput("");
    setShowSuggestions(false);
  }

  function removeTag(tag) {
    onChange(tags.filter((t) => t !== tag));
  }

  function handleKeyDown(e) {
    if ((e.key === "Enter" || e.key === ",") && input.trim()) {
      e.preventDefault();
      addTag(input);
    } else if (e.key === "Backspace" && !input && tags.length) {
      removeTag(tags[tags.length - 1]);
    } else if (e.key === "Escape" && showSuggestions && suggestions.length > 0) {
      e.preventDefault();
      setShowSuggestions(false);
    }
  }

  const atLimit = tags.length >= MAX_TAGS_PER_TASK;

  return (
    <div>
      {tags.length > 0 && (
        <div className="tag-list">
          {tags.map((tag) => (
            <span key={tag} className="tag-chip">
              <span>#{tag}</span>
              <button
                type="button"
                className="tag-remove"
                onClick={() => removeTag(tag)}
                aria-label={`Hapus tag ${tag}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="tag-input-wrap">
        <input
          id={id}
          type="text"
          className="field-control"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setShowSuggestions(true);
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
          placeholder={
            atLimit
              ? `Maksimal ${MAX_TAGS_PER_TASK} tag tercapai`
              : "Ketik tag lalu tekan Enter..."
          }
          disabled={atLimit}
        />

        {showSuggestions && suggestions.length > 0 && input && (
          <div className="tag-suggestions" role="listbox" aria-label="Saran tag">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                className="suggestion-item"
                onMouseDown={(e) => {
                  e.preventDefault();
                  addTag(s);
                }}
              >
                #{s}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
