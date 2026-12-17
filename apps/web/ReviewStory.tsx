import { useEffect, useRef, useState } from "react";
export function ReviewStory() {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const articles = Array.from(root.current!.querySelectorAll("article"));
    let frame = 0;
    function measure() {
      frame = 0;
      const mid = innerHeight * 0.52;
      const index = articles.reduce(
        (best, item, i) => (item.getBoundingClientRect().top <= mid ? i : best),
        0,
      );
      setActive(index);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure);
    }
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <section className="chapter review">
      <div className="label">01 &nbsp; / &nbsp; The review</div>
      <h2>
        From scan to <i>sign-off.</i>
      </h2>
      <div className="sequence" ref={root}>
        <div className="scene" aria-hidden="true" data-page={active}>
          <span className="folio">
            INV–042 &nbsp; / &nbsp; 0{active + 1} OF 03
          </span>
          <div className="leaf result">
            <small>MOCK ERP &nbsp; / &nbsp; RECEIPT</small>
            <b>€119.00</b>
            <span>INV-042 &nbsp; · &nbsp; Posted once</span>
            <div className="seal">✓</div>
            <div className="barcode" />
          </div>
          <div className="leaf original">
            <img src="./invoice.png" alt="" />
            <span />
          </div>
          <div className="leaf reading">
            <small>OCR &nbsp; / &nbsp; EXTRACTED TOTAL</small>
            <b>
              €1<mark>7</mark>9
            </b>
            <span>Confidence &nbsp; 61%</span>
            <div className="meter" />
            <small>Review threshold &nbsp; 90%</small>
          </div>
        </div>
        <div className="steps">
          {[
            [
              "€179",
              "Flag the mismatch",
              "The scanner reports 61% confidence. Its total is €60 higher than the sum of the line items.",
            ],
            [
              "€119",
              "Verify the source",
              "Compare the highlighted amount with the original. Save a correction and a reason.",
            ],
            [
              "1 receipt",
              "Approve once",
              "Send the same PDF again. The existing receipt comes back.",
            ],
          ].map(([value, title, copy], index) => (
            <article key={title} data-active={index === active}>
              <div className="proof">
                <small>
                  {["Scanner output", "Source document", "Mock ERP"][index]}
                </small>
                <strong>{value}</strong>
                <svg
                  viewBox="0 0 100 76"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinejoin="round"
                >
                  {index === 0 ? (
                    <>
                      <path d="M12 24V10H28M12 52V66H28M72 10H88V24M72 66H88V52M25 25H75M25 51H75" />
                      <path strokeWidth="6" stroke="#174bc4" d="M4 38H96" />
                    </>
                  ) : index === 1 ? (
                    <>
                      <path d="M23 6H68L80 18V70H23ZM68 6V18H80M32 28H68M32 37H56" />
                      <path stroke="#ffda71" strokeWidth="14" d="M31 53H86" />
                      <path d="M34 53H74" />
                    </>
                  ) : (
                    <>
                      <circle cx="50" cy="38" r="32" />
                      <circle cx="50" cy="38" r="27" strokeDasharray="2 3" />
                      <path strokeWidth="5" d="M34 38L45 49L67 26" />
                    </>
                  )}
                </svg>
              </div>
              <h3>{title}</h3>
              <p>{copy}</p>
              {index === 2 && (
                <a href="./#/app" className="primary">
                  Review the invoice →
                </a>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
