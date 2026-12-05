import React, { useCallback } from "react";
import { useNavigate } from "react-router";

export default function AComponent(incomingProps = {}) {
  const navigate = useNavigate();
  const { children, href, ...rest } = incomingProps || {};

  const isHashLink = typeof href === 'string' && href.startsWith('#');

  const isInternal = (() => {
    if (!href) return false;
    try {
      // Absolute URL: compare hostnames
      const url = new URL(href, window.location.origin);
      return url.origin === window.location.origin;
    } catch {
      // Relative URL treated as internal
      return typeof href === 'string' && (href.startsWith('/') || href.startsWith('#'));
    }
  })();

  const handleClick = useCallback(
    (e) => {
      if (!isInternal || !href) return; // Let browser handle external links
      e.preventDefault();

      if (isHashLink) {
        // For hash links on the same page, use window.location.hash to trigger scroll
        window.location.hash = href;
      } else {
        // Use client-side navigation for internal links so query changes are handled
        try {
          const url = new URL(href, window.location.origin);
          navigate(`${url.pathname}${url.search}${url.hash}`);
        } catch {
          navigate(href);
        }
      }
    },
    [isInternal, href, isHashLink, navigate]
  );

  // 連結維持行內文字的樣子;點擊區用 after: 墊一塊以連結為中心、高 44px、寬至少 44px 的透明區(手機 App 體驗標準第 4 條)。
  // 目錄這類一行一個連結的清單,行距在 src/index.css 拉開到 44px,上下兩條的墊層才不疊在一起。
  const HIT_AREA_CLASS = "relative after:content-[''] after:absolute after:left-1/2 after:top-1/2 after:-translate-x-1/2 after:-translate-y-1/2 after:h-11 after:w-full after:min-w-11";

  // External links open in new tab; internal links navigate in-app
  const linkProps = isInternal
    ? { onClick: handleClick }
    : { target: "_blank", rel: "noopener noreferrer" };

  return (
    <a
      href={href}
      {...rest}
      {...linkProps}
      className={"underline text-blue-600 hover:text-blue-800 active:text-blue-900 visited:text-purple-600 " + HIT_AREA_CLASS}
    >
      {children}
    </a>
  );
}
