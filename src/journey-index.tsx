import { Link } from 'react-router-dom';
import { places, placeUrl } from './data';
import { journeys } from './journeys';
import { Action, Figure, Label, TextLink } from './ui';

export function CuratedJourneys() {
  return (
    <section id="journeys" className="shell journey-section" aria-labelledby="journey-heading">
      <div className="journey-section-head">
        <h2 id="journey-heading">Curated journeys.</h2>
        <p className="lede">Choose a route, then make it your own in the itinerary planner.</p>
      </div>
      <div className="journey-list">
        {journeys.map(journey => (
          <article className="journey-row" key={journey.slug}>
            <Figure id={journey.photo} />
            <div className="journey-copy">
              <Label>{journey.theme}</Label>
              <h3>{journey.name}</h3>
              <p>{journey.description}</p>
              <ul aria-label="Stops on this route">
                {journey.days.flat().map(slug => (
                  <li key={slug}><Link to={placeUrl(slug)}>{places[slug].name}</Link></li>
                ))}
              </ul>
              <div className="button-row">
                <Action to={`/planner?journey=${journey.slug}`}>Preview itinerary<span className="sr-only"> for {journey.name}</span></Action>
                <TextLink to={`/culture/${journey.story}`}>Read the story</TextLink>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
