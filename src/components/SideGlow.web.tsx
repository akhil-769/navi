import './side-glow.css';

/** Beside the app on laptops: warm light on the person's side and blue on NaVi's, drifting slowly. */
export function SideGlow() {
  return (
    <div aria-hidden className="navi-sides">
      <i className="navi-dawn" />
      <i className="navi-sky" />
      <i className="navi-orbit" />
    </div>
  );
}
