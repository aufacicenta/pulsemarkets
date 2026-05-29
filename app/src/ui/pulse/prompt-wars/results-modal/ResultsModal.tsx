import clsx from "clsx";
import { useEffect, useState } from "react";

import { Modal } from "ui/modal/Modal";
import { Typography } from "ui/typography/Typography";
import { Grid } from "ui/grid/Grid";
import { Card } from "ui/card/Card";
import ipfs from "providers/ipfs";
import { Icon } from "ui/icon/Icon";
import { useEVMPromptWarsMarketContractContext } from "context/evm/prompt-wars-market-contract/useEVMPromptWarsMarketContractContext";
import { Player } from "context/evm/prompt-wars-market-contract/PromptWarsMarketContractContext.types";

import styles from "./ResultsModal.module.scss";
import { ResultsModalOutcomeToken, ResultsModalProps } from "./ResultsModal.types";

const parsePrompt = (prompt?: string) => {
  if (!prompt) {
    return { prompt: "Loading" };
  }

  try {
    const parsed = JSON.parse(prompt);

    return {
      prompt: parsed.value || prompt,
      negativePrompt: parsed.negative_prompt,
    };
  } catch {
    return { prompt };
  }
};

const playerToOutcomeToken = (player?: Player): ResultsModalOutcomeToken | undefined => {
  if (!player) {
    return undefined;
  }

  const parsedPrompt = parsePrompt(player.prompt);

  return {
    outcomeId: player.id,
    outputImgUrl: player.outputImgUri ? ipfs.asHttpsURL(player.outputImgUri) : "/shared/loading-spinner.gif",
    prompt: parsedPrompt.prompt,
    negativePrompt: parsedPrompt.negativePrompt,
    result: player.result || "TBD",
  };
};

export const ResultsModal: React.FC<ResultsModalProps> = ({ onClose, className, marketContractValues }) => {
  const [outcomeToken, setOutcomeToken] = useState<ResultsModalOutcomeToken | undefined>();
  const [winnerOutcomeToken, setWinnerOutcomeToken] = useState<ResultsModalOutcomeToken | undefined>();

  const contract = useEVMPromptWarsMarketContractContext();

  const { resolution, market, isResolved, currentPlayer } = marketContractValues;
  const winnerPlayerId = resolution.playerId as `0x${string}` | undefined;

  useEffect(() => {
    const loadResults = async () => {
      const currentOutcomeToken = playerToOutcomeToken(currentPlayer);
      setOutcomeToken(currentOutcomeToken);

      if (!isResolved || !winnerPlayerId) {
        return;
      }

      const winnerPlayer = await contract.getPlayer(winnerPlayerId);
      const winnerOutcome = playerToOutcomeToken(winnerPlayer);

      setWinnerOutcomeToken(winnerOutcome);
      setOutcomeToken(winnerOutcome || currentOutcomeToken);
    };

    loadResults();
  }, []);

  return (
    <Modal
      className={clsx(styles["results-modal"], className)}
      isOpened
      aria-labelledby="Prompt Wars Reveal Progress Modal Window"
      onClose={onClose}
      fullscreenVariant="default"
    >
      <Modal.Header onClose={onClose}>
        <Typography.Headline2 className={styles["results-modal__title"]} flat>
          Results <span>(closest to 0 wins)</span>
        </Typography.Headline2>
        <Typography.Text flat>
          Winner:{" "}
          <>
            {winnerPlayerId ? (
              <>
                {winnerPlayerId}, {winnerOutcomeToken?.result || "Loading"}
              </>
            ) : (
              "TBD"
            )}
          </>
        </Typography.Text>
      </Modal.Header>
      <Modal.Content>
        <Grid.Row>
          <Grid.Col lg={4} className={styles["results-modal__img-col"]}>
            <Card>
              <Card.Content className={styles["results-modal__img-col--content"]}>
                <img src={ipfs.asHttpsURL(market.imageUri)} alt="source" />
              </Card.Content>
            </Card>
          </Grid.Col>
          <Grid.Col lg={4} className={styles["results-modal__img-col"]}>
            <Card>
              <Card.Content className={styles["results-modal__img-col--content"]}>
                <div className={styles["results-modal__outcome-ids-list"]}>
                  {[currentPlayer?.id, winnerPlayerId]
                    .filter((playerId, index, playerIds): playerId is string => Boolean(playerId) && playerIds.indexOf(playerId) === index)
                    .map((playerId) => (
                      <div
                        key={playerId}
                        className={styles["results-modal__outcome-ids-list--item"]}
                        onClick={() => undefined}
                        onKeyPress={() => undefined}
                        role="button"
                        tabIndex={0}
                      >
                        <div className={styles["results-modal__outcome-ids-list--item-left"]}>
                          <Typography.Description
                            flat
                            className={clsx({
                              [styles["results-modal__outcome-ids-list--item-winner"]]: playerId === winnerPlayerId,
                            })}
                          >
                            {playerId === winnerPlayerId && <Icon name="icon-medal-first" />} {playerId}
                          </Typography.Description>
                        </div>
                        <div className={styles["results-modal__outcome-ids-list--item-right"]}>
                          <Icon name="icon-chevron-right" />
                        </div>
                      </div>
                    ))}
                </div>
              </Card.Content>
            </Card>
          </Grid.Col>
          <Grid.Col lg={4} className={styles["results-modal__img-col"]}>
            <Card>
              <Card.Content className={styles["results-modal__img-col--content"]}>
                <img src={outcomeToken?.outputImgUrl || "/shared/loading-spinner.gif"} alt="output" />
              </Card.Content>
            </Card>
          </Grid.Col>
        </Grid.Row>
      </Modal.Content>
      <Modal.Actions className={styles["results-modal__modal-actions"]}>
        <Grid.Row className={styles["results-modal__modal-actions--row"]}>
          <Grid.Col lg={3}>
            <Typography.Description>Account</Typography.Description>
            <Typography.Text className={styles["results-modal__modal-actions--text"]}>
              {outcomeToken?.outcomeId || "Loading"}
            </Typography.Text>
          </Grid.Col>
          <Grid.Col lg={3}>
            <Typography.Description>Prompt</Typography.Description>
            <Typography.Text className={styles["results-modal__modal-actions--text"]}>
              {outcomeToken?.prompt || "Loading"}
            </Typography.Text>
          </Grid.Col>
          <Grid.Col lg={3}>
            <Typography.Description>Negative Prompt</Typography.Description>
            <Typography.Text className={styles["results-modal__modal-actions--text"]}>
              {outcomeToken?.negativePrompt || "n/a"}
            </Typography.Text>
          </Grid.Col>
          <Grid.Col lg={3}>
            <Typography.Description>Result (closest to 0 wins)</Typography.Description>
            <Typography.Headline2 flat>{outcomeToken?.result || "Loading"}</Typography.Headline2>
          </Grid.Col>
        </Grid.Row>
      </Modal.Actions>
    </Modal>
  );
};
