import {createSignal, onMount} from 'solid-js';
import {
  FRAGMENT_PREAMBLE,
  LANDING_FRAGMENT_NOTE_AFTER_HASH,
  TAGLINE,
} from '../marketing';
import {IMG_FRAGMENT} from '../utils/constant';
import {truncateUrl} from '../utils/truncateUrl';
import {Card} from './Card';
import {Footer} from './Footer';
import {TabbedSelector} from './TabbedSelector';
import {TerminalBlock} from './TerminalBlock';

export const LandingPage = () => {
  const origin = window.location.origin;
  const url = (fragment: string) => `${origin}/${fragment}`;
  const [visible, setVisible] = createSignal(false);
  onMount(() => {
    document.fonts.ready.then(() => setVisible(true));
  });
  return (
    <main
      class={`min-h-screen flex flex-col items-center justify-center gap-4 p-4 ${visible() ? 'animate-fade-in' : 'opacity-0'}`}
    >
      <div class="w-full max-w-2xl space-y-4">
        <div class="flex flex-col items-center gap-1 mb-6">
          <span class="font-brand text-8xl font-bold text-emerald-400 tracking-tight">
            txtshr
          </span>
          <a
            href="https://github.com/aren55555/txtshr"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-700 text-slate-400 text-xs hover:border-slate-500 hover:text-slate-200 transition"
          >
            <svg
              class="w-3 h-3"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
            </svg>
            Open Source
          </a>
        </div>
        <Card>
          <p class="text-slate-300 text-sm leading-relaxed mb-6">{TAGLINE}</p>

          <div class="space-y-4">
            <div>
              <h3 class="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Install
              </h3>
              <TabbedSelector
                tabs={[
                  {
                    title: 'Mobile',
                    content: (
                      <div class="bg-slate-950 border border-slate-800 rounded-lg px-4 py-3 flex justify-center overflow-hidden">
                        <div class="flex flex-wrap items-start justify-center gap-3">
                          <a
                            href="https://apps.apple.com/us/app/txtshr/id6767940916"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <img
                              src="/app-store-badge.svg"
                              alt="Download on the App Store"
                              class="h-10 w-auto"
                            />
                          </a>
                          <a
                            href="https://f-droid.org/packages/run.txtshr.txtshr/"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <img
                              src="/f-droid-badge.svg"
                              alt="Get it on F-Droid"
                              class="h-10 w-auto"
                            />
                          </a>
                          <div class="flex flex-col items-center gap-0.5">
                            <a
                              href="https://play.google.com/store/apps/details?id=run.txtshr.txtshr"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <img
                                src="/google-play-badge.svg"
                                alt="Get it on Google Play"
                                class="h-10 w-auto"
                              />
                            </a>
                            <p class="text-[10px] text-slate-500 text-center leading-tight w-[135px]">
                              Closed testing.
                              <br />
                              <a
                                href="https://groups.google.com/g/txtshr-testers/c/eqmQhE0Cu00"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="text-violet-400 underline hover:text-violet-300"
                              >
                                Request access.
                              </a>
                            </p>
                          </div>
                        </div>
                      </div>
                    ),
                  },
                  {
                    title: 'Mac (brew)',
                    content: (
                      <TerminalBlock command="brew install aren55555/tap/txtshr" />
                    ),
                  },
                  {
                    title: 'go',
                    content: (
                      <TerminalBlock command="go install github.com/aren55555/txtshr/cli@latest" />
                    ),
                  },
                ]}
              />
            </div>
            <div>
              <h3 class="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Usage
              </h3>
              <TabbedSelector
                tabs={[
                  {
                    title: 'Share Text',
                    content: (
                      <TerminalBlock
                        command='echo "secret message" | txtshr --password demo'
                        highlightBrand
                        output={[
                          <a
                            href={url(
                              '#c=66lCuX9ITDy4_3pt55cETSJoonKY6ZRt5cpV4fkV6A&n=vYbEaAamnXzfg4JN&s=3CdNmFsFwcuhpHDjuIEQjg&v=1',
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            class="underline hover:text-violet-300"
                          >
                            {url(
                              '#c=66lCuX9ITDy4_3pt55cETSJoonKY6ZRt5cpV4fkV6A&n=vYbEaAamnXzfg4JN&s=3CdNmFsFwcuhpHDjuIEQjg&v=1',
                            )}
                          </a>,
                        ]}
                      />
                    ),
                  },
                  {
                    title: 'Share a File',
                    content: (
                      <TerminalBlock
                        command="cat notes.txt | txtshr --password demo"
                        highlightBrand
                        output={[
                          <a
                            href={url(
                              '#c=J8tvGjFMz0lBbwz0o4pbqZMFHU6rcSmv-Rq2ETygyUAE0Ms&n=RJXc2D1a8S4YlY4V&s=SY2UMBCqxhcYNqyYSUJ_eQ&v=1',
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            class="underline hover:text-violet-300"
                          >
                            {url(
                              '#c=J8tvGjFMz0lBbwz0o4pbqZMFHU6rcSmv-Rq2ETygyUAE0Ms&n=RJXc2D1a8S4YlY4V&s=SY2UMBCqxhcYNqyYSUJ_eQ&v=1',
                            )}
                          </a>,
                        ]}
                      />
                    ),
                  },
                  {
                    title: 'Share an Image',
                    content: (
                      <TerminalBlock
                        command="base64 photo.jpg | txtshr --password demo -r aren55555/txtshr-renderers/jpeg"
                        highlightBrand
                        output={[
                          <a
                            href={url(IMG_FRAGMENT)}
                            target="_blank"
                            rel="noopener noreferrer"
                            class="underline hover:text-violet-300"
                          >
                            {truncateUrl(url(IMG_FRAGMENT))}
                          </a>,
                        ]}
                      />
                    ),
                  },
                  {
                    title: 'Share a Diagram',
                    content: (
                      <TerminalBlock
                        command="cat diagram.mmd | txtshr --password demo -r aren55555/txtshr-renderers/mermaid"
                        highlightBrand
                        output={[
                          <a
                            href={url(
                              '#c=TiOZmdO1vs7kQ8rFPwo3ldvoUsPC2geayMF1iVieV2wf2y07GgmhHt0UBKlLD106wdJtGV6eqa9Rm4TYr_obhOhVX0GFN5-v8lSU0yi04pM8DCQvvrN2q_CKT8mKH-FW9Ht6k8PJrXdFfKG9J7zj-78_DLKEUCjKMeWV6h6YRUvy655Ffvwt-mnIk1fI5-lx2M9-EPN9CeDM04SsKSDmeylZvo8bGGpKjf6NmxFtlOGCIu5jVrOw0IUeML_hu9tlWxWeFFjqLtcUj1P8k-xvBacJZ1Nzfl2hikbF-zXlieMLXKQI03gHHjVuxges9Uq2IYh50rxHG_ANTQQ4M8yiSD6O84VBb3Qu1SG0Cmzn2xQXEr9gfU_JXVLn0MxkF3389nfprRzx2oJEaPUG4EeNb7WHEnERrWNgajhNPJejMN8_EUPhMnXUhLHzfM7cAdeTovHanf06q5P7vEeXjyMiLtkZ-OZAQoGxqumMdD3wYDX1vgXURfb0Vs8XRl2FHOwmpIRmBL-x2BgztKA_QyaLiGZ9jQQdcB5FUHbhB1qx1NHjKy7W8_YwlvWIYAPFoN749jvaMK2TXJYpSWznCHFHu6VSUIszWRmHmd_U22kDJJ8X5MR4wUWZKsl0qBdT4JMub3iuvtsQ5uiIRUh0D0Q1lY-cp-yY7woAbo8cNBGUmNHoSgTt5HoSQ3sHGbar89xJ00ZGUAeYtRfxUqbgKx0Hb6qEEUrRN0WqsyJhApn41SuYXu9sd-PWO68hI0I325rVQFlcRlqjroyeTIlGkUCdLyKGWlHaJ9_42JhrX5QG2HxlcHhJLFJyHBgAJG4rPuE-swoVgls3lJL6rct5-cMVVHJlSQHxtBv2FLCw5OS3pnflI1LzVwv8P5NoMgcv75r-UQSe-QYkQeUOs5DUnjFUYV9eDSJrKbZZ_XGaNbX2UTyMoAKqAu4pCg6B5jFnz77AVHGZ8he83EIPtLIJHuTLB7qI0cDnWAl6rx--kT_PAWKoB3GzQB-5aiLRDBmVOA1L60cUYrEiXLctQcVdf-OPjx-XVYn-gjmAY4Dcsj9UdNQxe1jOjpUlEM6e0GXeC_PGAfCSThFzJwWJIktvRcfys6o8oJMrIMhfBK1QWSrHi3uE8jOJLxf7ojg6nQGUWZpPKpC5mKSS5v1QEIGkT1ERQRcA5zD2t40a7UuqKhxTmSvFUBWg_Kjj4nE57vKGYswM5OPLnPsALGS12r6FwkkXRJ_NLnlXnp6B7zLHIimc6Dzdg6FDYcPIJ2kTN18RiMLqO9TkEbrxpTsOLBLQF8bx97eDwP9FKyHs8ri2pRohYq1QvEoTpH1tjIjI74RYAvyWyvKxJ-CK7eTSVlanW00aurMCgH764WmTyW4RnuPE95wyiy9z4OCc5XrbD-7ZiLSKfmsTRRPKLmpH5-36YlJgzXp4Ni1bVwoWzysBBsm-zbC8GYPQnINfIFa_qnY4TZoOg_YQUAWRAgTGWn7jNSb70RDWjBb6bVXPhCYyDN6_wSzKPZnlmEOwsm4SURcJY7_FNy-8c634Xmcds7pH6iRJcRRlhR08iMv63AyvX8g1pSr_tVSbJFB_fgR9ztDSwHWCR85rXqIQKI0HBbsV3RarSO0ML6e-R27BpaRnUwYQ6iXlxwHumid5f_P59VXCLHXBjYDD54EvKFx3Oep9NL9Jz4TCEsO-8Bsx5dn2r9pgCmMTkIFWiyguzJjhIavOjg5DoOeJ8uwn0VEcOMV1si5WsRcYTnCsZ-MKFQVF7jQipy6o5-qeCQi-x5XJHV3Zco40_0s4fcORqw&n=4o0a0Vq3UPFlKw2F&s=6W1tQhT8Q8tkwVXERBbAWQ&v=1&r=aren55555%2Ftxtshr-renderers%2Fmermaid',
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            class="underline hover:text-violet-300"
                          >
                            {truncateUrl(
                              url(
                                '#v=1&s=6W1tQhT8Q8tk…&r=aren55555%2Ftxtshr-renderers%2Fmermaid',
                              ),
                            )}
                          </a>,
                        ]}
                      />
                    ),
                  },
                  {
                    title: 'No Password',
                    content: (
                      <TerminalBlock
                        command='echo "check this out" | txtshr --insecure'
                        highlightBrand
                        output={[
                          <a
                            href={url('#c=Y2hlY2sgdGhpcyBvdXQK&v=0')}
                            target="_blank"
                            rel="noopener noreferrer"
                            class="underline hover:text-violet-300"
                          >
                            {url('#c=Y2hlY2sgdGhpcyBvdXQK&v=0')}
                          </a>,
                        ]}
                      />
                    ),
                  },
                ]}
              />
            </div>
          </div>

          <div class="mt-6 pt-5 border-t border-slate-800">
            <div class="flex items-start gap-3">
              <svg
                class="w-4 h-4 text-emerald-400 mt-0.5 shrink-0"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fill-rule="evenodd"
                  d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z"
                  clip-rule="evenodd"
                />
              </svg>
              <p class="text-sm text-slate-400 leading-relaxed">
                {FRAGMENT_PREAMBLE}
                <code class="font-mono text-slate-400 bg-slate-800 px-1 rounded">
                  #
                </code>
                {LANDING_FRAGMENT_NOTE_AFTER_HASH}
              </p>
            </div>
          </div>
        </Card>
        <div class="flex justify-center">
          <Footer />
        </div>
      </div>
    </main>
  );
};
