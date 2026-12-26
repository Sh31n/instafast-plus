  // Instagram's ad label in the languages it is served in (exact text of one element).
  const SPONSORED_LABEL_RE = new RegExp("^(?:" + [
    "sponsored", "sponsorlu", "patrocinad[oa]", "publicidade?", "an[úu]ncio", "gesponsert", "gesponsord",
    "sponsoris[ée]e?", "commandit[ée]", "sponsorizzato", "sponsorowane", "sponset", "sponsrad", "sponsoreret",
    "sponsoroitu", "bersponsor", "sponzorov[aá]n[oé]", "sponzorirano", "hirdet[ée]s", "sponsorizat",
    "реклама", "спонсорирано", "χορηγούμενη", "được tài trợ", "ממומן", "במימון", "مُموَّل", "ممول",
    "प्रायोजित", "ได้รับการสนับสนุน", "広告", "광고", "贊助", "赞助内容"
  ].join("|") + ")$", "i");

  function isSponsoredLabel(el) {
    if (!el || el.children.length > 0) return false;
    const raw = String(el.textContent || "");
    if (!raw || raw.length > 40) return false;
    if (el.closest && el.closest("[data-if-injected]")) return false;
    return SPONSORED_LABEL_RE.test(raw.replace(/[\u200B-\u200F\u2060\uFEFF]/g, "").replace(/^[\s·•]+|[\s·•]+$/g, ""));
  }

  function isSponsoredArticle(art) {
    if (!art || art.nodeType !== 1) return false;
    if (art.getAttribute("data-ad-feed-item") === "true" || art.getAttribute("data-if-ad-kind") === "sponsored" || art.getAttribute("data-if-ad-kind") === "feed") {
      return true;
    }
    if (!art.querySelector) return false;
    if (art.querySelector('a[href*="l.instagram.com"][href*="ad_id="]')) return true;
    // The label sits above the like/comment row. Never look below it: captions and
    // comments may contain the same word.
    const actions = art.querySelector("section");
    const nodes = art.querySelectorAll("span, a, [aria-label]");
    for (let i = 0; i < nodes.length && i < 120; i++) {
      const el = nodes[i];
      if (actions && (actions.compareDocumentPosition(el) & 4)) break;
      if (isSponsoredLabel(el) || SPONSORED_LABEL_RE.test(el.getAttribute("aria-label") || "")) return true;
    }
    return false;
  }

  // Every sponsored card on the page. Reels, and some feed layouts, are plain <div>s:
  // there, climb from the label to the list item that holds exactly this one post.
  function findSponsoredCards(inReels) {
    const cards = new Set();
    document.querySelectorAll("article").forEach(function (art) {
      if (isSponsoredArticle(art)) cards.add(art);
    });
    if (!inReels && location.pathname !== "/") return cards;
    const unit = inReels ? "video" : "article, video, time";
    document.querySelectorAll("main span, main a").forEach(function (el) {
      if (!isSponsoredLabel(el) || el.closest("article")) return;
      let card = el;
      while (card.parentElement && card.parentElement.tagName !== "MAIN") {
        const own = card.querySelectorAll(unit).length;
        if (card.parentElement.querySelectorAll(unit).length > own) {
          // Siblings hold other posts. Only a card with media of its own is an ad post.
          if (card.querySelector("video, img")) {
            cards.add(card);
            return;
          }
          if (own > 0) return;
        }
        card = card.parentElement;
      }
    });
    return cards;
  }
